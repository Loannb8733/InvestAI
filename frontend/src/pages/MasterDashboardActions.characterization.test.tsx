import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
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

const DONE_KEY = 'investai-onboarding-done-u1'
const server = createFakeServer()
const { calls, routes } = server
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const loaded = () => ['GET /dashboard', ...SECONDARY].every((route) => urls().includes(route))
const shown = (text: string) => screen.queryByText(text) !== null
const charted = () => loaded() && shown('Patrimoine global') && !shown('Chargement du graphique…')
const where = () => screen.queryByTestId('where')?.textContent ?? null
const wizard = () => visibleText(screen.getByText('Passer le guide').closest('.fixed') as HTMLElement)

function Where() {
  const location = useLocation()
  return <p data-testid="where">{`${location.pathname}${location.search}`}</p>
}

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
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )
  await until(ready)
  return view.container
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
  localStorage.setItem(DONE_KEY, 'true')
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Accueil — graphique', () => {
  it('charge le graphique de performance à la demande', async () => {
    await open()
    const chart = screen.queryByText(/^Courbe :/)?.textContent ?? null
    await golden('graphique', { calls, fallback: shown('Chargement du graphique…'), chart })
  })
})

describe('Accueil — navigation', () => {
  it('mène aux pages liées', async () => {
    const targets: Record<string, string | null> = {}
    for (const name of ['Nouvel audit', 'Signaux Alpha', 'Simuler DCA']) {
      await open()
      calls.length = 0
      fireEvent.click(screen.getByText(name))
      await pause(50)
      targets[name] = where()
      cleanup()
    }
    await golden('navigation', { targets, calls })
  })
})

function startEmpty() {
  routes['GET /dashboard'] = ok(METRICS_EMPTY)
  routes['GET /crowdfunding/dashboard'] = ok(CROWDFUNDING_EMPTY)
  routes['GET /crowdfunding/audits'] = ok([])
}

describe('Accueil — guide de démarrage', () => {
  it('déroule le guide puis mène au portefeuille', async () => {
    localStorage.removeItem(DONE_KEY)
    startEmpty()
    await open(() => loaded() && shown('Passer le guide'))
    const steps = [wizard()]
    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: /Suivant/ }))
      steps.push(wizard())
    }
    fireEvent.click(screen.getByRole('button', { name: /Commencer/ }))
    await pause(50)
    await golden('guide_complet', { steps, where: where(), stored: localStorage.getItem(DONE_KEY) })
  })

  it('passe le guide et ne le remontre plus', async () => {
    localStorage.removeItem(DONE_KEY)
    startEmpty()
    await open(() => loaded() && shown('Passer le guide'))
    fireEvent.click(screen.getByText('Passer le guide'))
    await pause(50)
    const skipped = { where: where(), stored: localStorage.getItem(DONE_KEY) }
    cleanup()
    await open()
    await golden('guide_passe', { skipped, again: shown('Passer le guide') })
  })
})
