import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import MasterDashboardPage from '@/pages/MasterDashboardPage'
import { http } from '@/shared/api/http'
import { CROWDFUNDING_EMPTY, METRICS_EMPTY, NOW, SECONDARY, homeRoutes } from '@/test/homeFixtures'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@/components/charts/PortfolioAreaChart', () => ({
  default: ({ data, period }: { data: unknown[]; period: number }) => <p>{`Courbe : ${data.length} points, période ${period} j`}</p>,
}))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const failure = () => ({ status: 500, data: { detail: 'boom' } })
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const loaded = () => ['GET /dashboard', ...SECONDARY].every((route) => urls().includes(route))
const shown = (text: string | RegExp) => () => screen.queryByText(text) !== null
const charted = () => loaded() && shown('Patrimoine global')() && !shown('Chargement du graphique…')()

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/home/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = charted) {
  const view = renderWithQuery(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<MasterDashboardPage />} />
      </Routes>
    </MemoryRouter>,
  )
  await until(ready)
  return view.container
}

async function choosePeriod(label: string, days: number) {
  calls.length = 0
  fireEvent.click(screen.getByRole('button', { name: label }))
  await until(() => calls.some((c) => c.url === '/dashboard' && Number((c.params as { days?: number })?.days) === days))
  await pause(200)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(homeRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
  localStorage.setItem('investai-onboarding-done-u1', 'true')
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Accueil — lecture', () => {
  it('affiche le patrimoine global, les poches et les points d’attention', async () => {
    const container = await open()
    await golden('vue_complete', { calls, toasts, text: visibleText(container) })
  })

  it('accueille un utilisateur sans actif ni crowdfunding', async () => {
    routes['GET /dashboard'] = ok(METRICS_EMPTY)
    routes['GET /crowdfunding/dashboard'] = ok(CROWDFUNDING_EMPTY)
    routes['GET /crowdfunding/audits'] = ok([])
    const container = await open(() => loaded() && shown('Aucune donnée historique')())
    await golden('aucun_actif', { calls, toasts, text: visibleText(container) })
  })

  it('signale un patrimoine indisponible puis réessaie', async () => {
    routes['GET /dashboard'] = failure
    const container = await open(shown('Impossible de charger votre patrimoine'))
    await pause(300)
    const failed = { calls: [...calls], toasts: [...toasts], text: visibleText(container) }
    routes['GET /dashboard'] = homeRoutes()['GET /dashboard']
    calls.length = 0
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await until(() => urls().includes('GET /dashboard') && shown('Patrimoine global')() && !shown('Chargement du graphique…')())
    await golden('patrimoine_indisponible', { failed, retry: { calls, toasts, text: visibleText(container) } })
  })

  it('reste affiché quand le crowdfunding et les audits échouent', async () => {
    for (const route of SECONDARY) routes[route] = failure
    const container = await open()
    await pause(300)
    await golden('crowdfunding_indisponible', { calls, toasts, text: visibleText(container) })
  })
})

describe('Accueil — période', () => {
  it('relit le patrimoine sur 7 jours, 24 heures et depuis le début', async () => {
    const container = await open()
    const views: Record<string, unknown> = {}
    for (const [label, days] of [['7j', 7], ['24h', 1], ['Tout', 0]] as const) {
      await choosePeriod(label, days)
      views[label] = { calls: [...calls], text: visibleText(container).slice(0, 16) }
    }
    await golden('periodes', views)
  })

  it('remplace la page quand une période échoue', async () => {
    const container = await open()
    routes['GET /dashboard'] = failure
    await choosePeriod('90j', 90)
    await pause(300)
    await golden('periode_en_echec', { calls, toasts, text: visibleText(container).slice(0, 16) })
  })
})
