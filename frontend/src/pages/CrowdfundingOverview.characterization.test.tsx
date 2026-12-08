import type { ReactNode } from 'react'
import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import {
  between,
  disabledControls,
  failure,
  golden,
  invalidated,
  openCrowdfunding,
  pause,
  shown,
  snapshot as capture,
  until,
} from '@/test/crowdfundingHarness'
import { holdRequests } from '@/test/reportsHarness'
import { DASHBOARD, NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import DASHBOARD_EMPTY from '@/test/crowdfunding/dashboardEmpty.json'
import { reduceMotion } from '@/test/render'

type Datum = Record<string, string | number>
type PieProps = { data: Array<{ label: string; value: number }>; tooltip: (p: { datum: { label: string; value: number } }) => ReactNode }
type BarProps = {
  data: Datum[]
  keys: string[]
  indexBy: string
  axisBottom?: { format?: (v: string) => string }
  axisLeft?: { format?: (v: number) => string }
  tooltip: (p: { indexValue: string }) => ReactNode
}

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/pie', () => ({
  ResponsivePie: ({ data, tooltip }: PieProps) => (
    <div>
      <p>{`Camembert : ${data.map((d) => `${d.label} ${d.value}`).join(' ; ')}`}</p>
      {data[0] && <div>{tooltip({ datum: data[0] })}</div>}
    </div>
  ),
}))
vi.mock('@nivo/bar', () => ({
  ResponsiveBar: ({ data, keys, indexBy, axisBottom, axisLeft, tooltip }: BarProps) => (
    <div>
      <p>{`Barres ${keys.join('/')} (axe ${axisLeft?.format?.(1000)})`}</p>
      <p>{data.map((d) => `${axisBottom?.format?.(String(d[indexBy]))} ${keys.map((k) => d[k]).join('/')}`).join(' ; ')}</p>
      {data[0] && <div>{tooltip({ indexValue: String(data[0][indexBy]) })}</div>}
    </div>
  ),
}))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const loaded = () => shown('Cash-flows à venir')() && shown(/Prochains 3 mois/)()
const open = (ready = loaded) => openCrowdfunding('/crowdfunding', ready)
const snapshot = (container: HTMLElement) => ({ ...capture(calls, toasts, container), links: links(container) })
const syncButton = () => screen.getByRole('button', { name: /Synchroniser le calendrier|Synchronisation/ })

function links(container: HTMLElement) {
  return [...container.querySelectorAll('a')].map((a) => `${a.textContent?.trim()} -> ${a.getAttribute('href')}`)
}


async function sync(container: HTMLElement) {
  calls.length = 0
  toasts.length = 0
  const release = holdRequests(server.adapter)
  fireEvent.click(syncButton())
  await pause(100)
  const during = { label: syncButton().textContent?.trim(), disabled: disabledControls(container) }
  release()
  await until(() => syncButton().textContent?.includes('Synchroniser le calendrier') ?? false)
  await pause(200)
  return { during, after: { label: syncButton().textContent?.trim(), disabled: disabledControls(container) }, calls: [...calls], toasts: [...toasts], invalidated: [...invalidated] }
}

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = server.adapter
  server.reset(crowdfundingRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Vue d’ensemble — synthèse', () => {
  it('affiche la synthèse, la répartition, l’échéancier et les projets récents', async () => {
    const container = await open()
    await golden('vue_synthese', snapshot(container))
  })

  it('passe du chargement à la synthèse', async () => {
    const release = holdRequests(server.adapter)
    const container = await open(() => screen.queryAllByRole('tab').length === 3)
    await pause(200)
    const loading = visibleText(container)
    release()
    await until(loaded)
    await golden('vue_chargement', { loading, calls: [...calls] })
  })

  it('montre l’état vide sans projet', async () => {
    routes['GET /crowdfunding/dashboard'] = ok(DASHBOARD_EMPTY)
    routes['GET /crowdfunding/cashflow-schedule'] = ok([])
    const view = await open(shown('Aucun projet'))
    const empty = snapshot(view)
    cleanup()
    routes['GET /crowdfunding/dashboard'] = ok({
      ...DASHBOARD_EMPTY,
      funding_count: 1,
      delayed_count: 1,
      defaulted_count: 1,
      total_invested: 2500,
      projects: DASHBOARD.projects.slice(2, 4),
    })
    calls.length = 0
    const onlyPending = await open(shown('Total investi'))
    await golden('vue_vide', { empty, fundingDelayedDefaulted: { calls: [...calls], text: visibleText(onlyPending) } })
  })

  it('adapte les cartes : coût historique, retards, parrainage, sans défaut', async () => {
    const withoutOutstanding = Object.fromEntries(Object.entries(DASHBOARD).filter(([key]) => key !== 'platform_breakdown_outstanding'))
    routes['GET /crowdfunding/dashboard'] = ok({
      ...withoutOutstanding,
      delayed_count: 2,
      defaulted_outstanding: 0,
      total_referral: 25,
      total_interest_net: null,
      next_maturity: null,
      projects: DASHBOARD.projects.map((p) => ({ ...p, project_name: null })),
    })
    const container = await open()
    await golden('vue_variantes', { text: visibleText(container) })
  })
})

describe('Vue d’ensemble — échecs', () => {
  it('signale le tableau de bord en échec puis réessaie', async () => {
    routes['GET /crowdfunding/dashboard'] = failure
    const container = await open(shown('Réessayer'))
    await pause(200)
    const failed = snapshot(container)
    routes['GET /crowdfunding/dashboard'] = ok(DASHBOARD)
    calls.length = 0
    toasts.length = 0
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await until(loaded)
    await golden('vue_erreur', { failed, retry: { calls: [...calls], toasts: [...toasts], loaded: loaded() } })
  })

  it('signale l’échéancier en échec', async () => {
    routes['GET /crowdfunding/cashflow-schedule'] = failure
    const container = await open(shown(/Impossible de charger l’échéancier/))
    await pause(200)
    await golden('vue_echeancier_echec', snapshot(container))
  })

  it('affiche l’échéancier vide', async () => {
    routes['GET /crowdfunding/cashflow-schedule'] = ok([])
    const container = await open(shown(/Aucune échéance à venir/))
    const text = visibleText(container)
    await golden('vue_echeancier_vide', { text: between(text, 'Cash-flows à venir', 'Projets récents') })
  })
})

describe('Vue d’ensemble — synchronisation du calendrier', () => {
  it('synchronise le calendrier et le confirme', async () => {
    routes['POST /crowdfunding/sync-calendar'] = ok({ synced_events: 8 })
    const container = await open()
    const done = await sync(container)
    await golden('vue_sync_succes', done)
  })

  it('relaie la synchronisation en échec', async () => {
    routes['POST /crowdfunding/sync-calendar'] = failure
    const container = await open()
    const serverError = await sync(container)
    routes['POST /crowdfunding/sync-calendar'] = () => ({ status: 429, data: { detail: 'Rate limit exceeded: 5 per 1 minute' } })
    const rateLimited = await sync(container)
    await golden('vue_sync_echec', { serverError, rateLimited })
  })
})
