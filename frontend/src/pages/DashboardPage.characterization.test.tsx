import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import DashboardPage from '@/pages/DashboardPage'
import { http } from '@/shared/api/http'
import { METRICS_EMPTY, MUNITIONS_EMPTY, NOW, PANELS, dashboardRoutes } from '@/test/dashboardFixtures'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)
const live = vi.hoisted(() => ({ value: { prices: {} as Record<string, { price: number }>, connected: false } }))

vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})
vi.mock('@/hooks/useRealtimePrices', () => ({ useRealtimePrices: () => live.value }))

const server = createFakeServer()
const { calls, routes } = server
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const failure = () => ({ status: 500, data: { detail: 'boom' } })
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const loaded = () => ['GET /dashboard', ...PANELS].every((route) => urls().includes(route))
const shown = (text: string | RegExp) => () => screen.queryByText(text) !== null

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/dashboard/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = () => loaded() && screen.queryByText('Meilleures performances') !== null) {
  const view = renderWithQuery(
    <MemoryRouter initialEntries={['/crypto']}>
      <Routes>
        <Route path="/crypto" element={<DashboardPage />} />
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
  server.reset(dashboardRoutes())
  toasts.length = 0
  live.value = { prices: {}, connected: false }
  localStorage.clear()
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Poche crypto — lecture', () => {
  it('affiche le patrimoine, les panneaux et les listes', async () => {
    const container = await open()
    await golden('vue_complete', { calls, toasts, text: visibleText(container) })
  })

  it('accueille un utilisateur sans actif', async () => {
    routes['GET /dashboard'] = ok(METRICS_EMPTY)
    routes['GET /dashboard/munitions'] = ok(MUNITIONS_EMPTY)
    const container = await open(shown('Bienvenue sur InvestAI !'))
    await pause(300)
    await golden('aucun_actif', { calls, toasts, text: visibleText(container) })
  })

  it('signale un tableau de bord indisponible', async () => {
    routes['GET /dashboard'] = failure
    const container = await open(shown('Impossible de charger le tableau de bord'))
    await pause(1500)
    await golden('tableau_indisponible', { toasts, text: visibleText(container) })
  })

  it('reste lisible quand les panneaux échouent', async () => {
    for (const route of PANELS) routes[route] = failure
    const container = await open()
    await pause(1500)
    await golden('panneaux_indisponibles', { toasts, text: visibleText(container) })
  })

  it('affiche les cours en direct', async () => {
    live.value = { prices: { BTC: { price: 70000 } }, connected: true }
    const container = await open()
    await golden('cours_en_direct', { text: visibleText(container).slice(0, 12), indices: indicesText() })
  })
})

describe('Poche crypto — période et actualisation', () => {
  it('relit le tableau de bord sur 7 jours', async () => {
    const container = await open()
    calls.length = 0
    fireEvent.click(screen.getByRole('button', { name: '7j' }))
    await until(() => urls().includes('GET /dashboard') && screen.queryAllByText(/\(7j\)/).length > 0)
    await golden('periode_7j', { calls, text: visibleText(container) })
  })

  it('actualise le tableau de bord', async () => {
    await open()
    calls.length = 0
    fireEvent.click(screen.getByRole('button', { name: /Actualiser/ }))
    await until(() => urls().includes('GET /dashboard'))
    await golden('actualiser', { calls })
  })
})

function indicesText() {
  const title = screen.getByText(/Variation des prix BTC\/ETH\/SOL/)
  return visibleText(title.closest('[class*="rounded"]') as HTMLElement)
}
