import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import DashboardPage from '@/pages/DashboardPage'
import { http } from '@/shared/api/http'
import { NOW, PANELS, dashboardRoutes } from '@/test/dashboardFixtures'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})
vi.mock('@/hooks/useRealtimePrices', () => ({ useRealtimePrices: () => ({ prices: {}, connected: false }) }))

const server = createFakeServer()
const { calls } = server
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const loaded = () => ['GET /dashboard', ...PANELS].every((route) => urls().includes(route))
const widgets = () => [...document.querySelectorAll('[data-widget]')].map((node) => node.getAttribute('data-widget'))
const panel = (title: string | RegExp) => screen.getByText(title).closest('[class*="rounded"]') as HTMLElement
const where = () => screen.queryByTestId('where')?.textContent ?? null

function Where() {
  const location = useLocation()
  return <p data-testid="where">{`${location.pathname}${location.search}`}</p>
}

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/dashboard/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open() {
  const view = renderWithQuery(
    <MemoryRouter initialEntries={['/crypto']}>
      <Routes>
        <Route path="/crypto" element={<DashboardPage />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )
  await until(() => loaded() && screen.queryByText('Meilleures performances') !== null)
  calls.length = 0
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
  localStorage.clear()
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Poche crypto — affichage', () => {
  it('compare le patrimoine aux benchmarks', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Comparer aux benchmarks' }))
    await until(() => urls().includes('GET /dashboard/benchmarks'))
    const text = visibleText(panel(/Évolution du patrimoine/).parentElement?.parentElement as HTMLElement)
    await golden('benchmarks', { calls, text })
  })

  it('masque les montants et retient le choix', async () => {
    const container = await open()
    fireEvent.click(screen.getByRole('button', { name: /Masquer/ }))
    await pause(200)
    await golden('masquer_montants', { stored: localStorage.getItem('investai-privacy'), text: visibleText(container) })
  })

  it('personnalise les panneaux affichés', async () => {
    await open()
    const before = widgets()
    fireEvent.click(screen.getByRole('button', { name: /Personnaliser/ }))
    const menu = visibleText(panel('Personnaliser le tableau de bord'))
    fireEvent.click(screen.getByRole('button', { name: 'Munitions Disponibles' }))
    fireEvent.click(screen.getByRole('button', { name: 'Résumé IA' }))
    const hidden = widgets()
    const stored = JSON.parse(localStorage.getItem('investai-dashboard-layout') ?? 'null')
    fireEvent.click(screen.getByRole('button', { name: /Réinitialiser/ }))
    await pause(100)
    await golden('personnaliser', { before, menu, hidden, stored, reset: widgets(), storageKeys: Object.keys(localStorage) })
  })

  it('bascule le rendement total et le barème progressif', async () => {
    await open()
    const card = () => visibleText(panel('Répartition des Plus/Moins-values'))
    fireEvent.click(screen.getByRole('button', { name: 'Rendement total' }))
    const total = card()
    fireEvent.click(screen.getByRole('button', { name: 'Barème progressif' }))
    await golden('pnl_modes', { total, progressive: card() })
  })
})

describe('Poche crypto — navigation', () => {
  it('mène aux pages liées', async () => {
    const targets: Record<string, string | null> = {}
    for (const name of [
      'Ajouter un actif',
      'Nouvelle transaction',
      'Créer une alerte',
      'Voir plus',
      'Voir tout',
      'Définir mon allocation cible',
      'Détails',
    ]) {
      await open()
      fireEvent.click(screen.getByText(name))
      await pause(50)
      targets[name] = where()
      cleanup()
    }
    await open()
    fireEvent.click(screen.getByText('Total investi'))
    await pause(50)
    targets.Crowdfunding = where()
    await golden('navigation', targets)
  })
})
