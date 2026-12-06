import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import DashboardPage from '@/pages/DashboardPage'
import { http } from '@/shared/api/http'
import { METRICS, NOW, dashboardRoutes } from '@/test/dashboardFixtures'
import { createFakeServer, polyfillRadixPointer } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'

const realtime = vi.hoisted(() => vi.fn((_symbols: string[], _currency: string) => ({ prices: {}, connected: false })))

vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn(), useToast: () => ({ toast: vi.fn() }) }))
vi.mock('@/hooks/useRealtimePrices', () => ({ useRealtimePrices: realtime }))

const server = createFakeServer()
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const amounts = () => [...document.querySelectorAll('p')].map((node) => node.textContent ?? '')

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
}

async function open() {
  renderWithQuery(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
  await until(() => screen.queryByText(/Transactions récentes/) !== null)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(dashboardRoutes())
  realtime.mockClear()
  localStorage.clear()
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Poche crypto — devise', () => {
  it('affiche les montants et suit les cours dans la devise de l’utilisateur', async () => {
    resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: { ...SIGNED_IN_USER, preferredCurrency: 'USD' } })
    await open()
    expect(amounts().some((text) => text.startsWith('+') && text.includes('$'))).toBe(true)
    expect(realtime).toHaveBeenLastCalledWith(METRICS.asset_allocation.map((asset) => asset.symbol), 'USD')
  })
})

describe('Poche crypto — confidentialité', () => {
  it('reprend l’état masqué au chargement suivant', async () => {
    localStorage.setItem('investai-privacy', 'true')
    await open()
    expect(screen.getAllByText('••••••').length).toBeGreaterThan(0)
  })

  it('se lève sur un second geste', async () => {
    localStorage.setItem('investai-privacy', 'true')
    await open()
    fireEvent.click(screen.getByRole('button', { name: /Afficher/ }))
    expect(screen.queryByText('••••••')).not.toBeInTheDocument()
    expect(localStorage.getItem('investai-privacy')).toBe('false')
  })
})
