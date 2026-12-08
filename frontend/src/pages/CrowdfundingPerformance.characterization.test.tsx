import type { ReactNode } from 'react'
import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { between, disabledControls, failure, golden, openCrowdfunding, pause, shown, snapshot as capture, until } from '@/test/crowdfundingHarness'
import { holdRequests } from '@/test/reportsHarness'
import { NOW, PERFORMANCE, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import TAX_REPORT_2025 from '@/test/crowdfunding/taxReport2025.json'
import TAX_REPORT_CURRENT from '@/test/crowdfunding/taxReportCurrent.json'
import TAX_REPORT_EMPTY from '@/test/crowdfunding/taxReportEmpty.json'
import { reduceMotion } from '@/test/render'

type Datum = Record<string, string | number>
type BarProps = {
  data: Datum[]
  keys: string[]
  indexBy: string
  axisLeft?: { format?: (v: number) => string }
  legends?: Array<{ data?: Array<{ label: string }> }>
  tooltip: (p: { id: string; value: number; indexValue: string; color: string }) => ReactNode
}

vi.hoisted(async () => {
  const { NOW: now } = await import('@/test/crowdfundingFixtures')
  vi.useFakeTimers({ toFake: ['Date'], now })
})
const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/bar', () => ({
  ResponsiveBar: ({ data, keys, indexBy, axisLeft, legends, tooltip }: BarProps) => (
    <div>
      <p>{`Barres ${keys.join('/')} (axe ${axisLeft?.format?.(1000)}, légende ${legends?.[0]?.data?.map((l) => l.label).join('/')})`}</p>
      <p>{data.map((d) => `${d[indexBy]} ${keys.map((k) => d[k]).join('/')}`).join(' ; ')}</p>
      {data[0] && <div>{tooltip({ id: keys[0], value: Number(data[0][keys[0]]), indexValue: String(data[0][indexBy]), color: 'gris' })}</div>}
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
const loaded = () => shown('Détail par Projet')() && shown(/^À réconcilier/)()
const open = (ready = loaded) => openCrowdfunding('/crowdfunding?tab=performance', ready)
const snapshot = (container: HTMLElement) => capture(calls, toasts, container)

function taxSection() {
  const text = visibleText(document.body)
  return between(text, 'Fiscalité', 'Adresse : /crowdfunding?tab=performance')
}

function byYear(reports: Record<string, unknown>) {
  return (config: InternalAxiosRequestConfig) => {
    const year = String((config.params as { year?: number } | undefined)?.year)
    return year in reports ? { status: 200, data: reports[year] } : { status: 200, data: { ...TAX_REPORT_EMPTY, year: Number(year) } }
  }
}

function pick(year: string) {
  const combobox = screen.getByRole('combobox', { name: 'Année fiscale' })
  fireEvent.keyDown(combobox, { key: 'Enter' })
  const options = screen.getAllByRole('option').map((option) => option.textContent?.trim())
  fireEvent.keyDown(screen.getByRole('option', { name: year }), { key: 'Enter' })
  return options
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

describe('Performance — synthèse et détail', () => {
  it('affiche XIRR, graphique, détail par projet et fiscalité de l’année', async () => {
    const container = await open()
    await golden('performance_vue', { ...snapshot(container), combobox: screen.getByRole('combobox', { name: 'Année fiscale' }).textContent })
  })

  it('passe du chargement au détail', async () => {
    const release = holdRequests(server.adapter)
    const container = await open(() => screen.queryAllByRole('tab').length === 3)
    await pause(200)
    const loading = visibleText(container)
    release()
    await until(loaded)
    await golden('performance_chargement', { loading, calls: [...calls] })
  })

  it('montre l’état vide sans projet', async () => {
    routes['GET /crowdfunding/performance'] = ok({ projects: [] })
    const container = await open(shown('Aucun projet à analyser'))
    await pause(200)
    await golden('performance_vide', snapshot(container))
  })

  it('n’affiche pas de XIRR moyen sans projet calculable', async () => {
    routes['GET /crowdfunding/performance'] = ok({
      projects: PERFORMANCE.projects.map((p) => ({ ...p, realized_xirr: null, xirr_gap: null, status: 'completed', on_track: true })),
    })
    const container = await open()
    const text = visibleText(container)
    await golden('performance_sans_xirr', { text: between(text, 'Crowdfunding', 'Fiscalité') })
  })

  it('signale la performance en échec puis réessaie', async () => {
    routes['GET /crowdfunding/performance'] = failure
    const container = await open(shown('Réessayer'))
    await pause(200)
    const failed = snapshot(container)
    routes['GET /crowdfunding/performance'] = ok(PERFORMANCE)
    calls.length = 0
    toasts.length = 0
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await until(loaded)
    await golden('performance_erreur', { failed, retry: { calls: [...calls], toasts: [...toasts], loaded: loaded() } })
  })
})

describe('Performance — rapport fiscal', () => {
  it('change d’année fiscale', async () => {
    routes['GET /crowdfunding/tax-report'] = byYear({ 2025: TAX_REPORT_2025 })
    await open(() => shown('Détail par Projet')() && shown(/Aucun versement enregistré en 2026/)())
    const current = taxSection()
    const years: Record<string, unknown> = {}
    for (const year of ['2025', '2022', '2026']) {
      calls.length = 0
      const options = pick(year)
      await until(() => shown(`Fiscalité ${year}`)() && !shown('Chargement…')())
      years[year] = { options, calls: [...calls], text: taxSection() }
    }
    await golden('performance_fiscal_annees', { current, years, toasts: [...toasts] })
  })

  it('affiche le chargement du rapport de l’année choisie', async () => {
    routes['GET /crowdfunding/tax-report'] = byYear({ 2026: TAX_REPORT_CURRENT, 2024: TAX_REPORT_2025 })
    await open()
    const release = holdRequests(server.adapter)
    calls.length = 0
    pick('2024')
    await pause(200)
    const loading = { text: taxSection(), disabled: disabledControls() }
    release()
    await until(() => !shown('Chargement…')())
    await golden('performance_fiscal_chargement', { loading, calls: [...calls], loaded: taxSection() })
  })

  it('maquille le rapport fiscal en échec en année sans versement', async () => {
    routes['GET /crowdfunding/tax-report'] = failure
    const container = await open(() => shown('Détail par Projet')() && shown(/Aucun versement enregistré/)())
    await pause(200)
    await golden('performance_fiscal_echec', { calls: [...calls], toasts: [...toasts], text: taxSection(), disabled: disabledControls(container) })
  })
})
