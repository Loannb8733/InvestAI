import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import DashboardPage from '@/pages/DashboardPage'
import { http } from '@/shared/api/http'
import { NOW, PANELS, dashboardRoutes } from '@/test/dashboardFixtures'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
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
const page = () => visibleText(document.body).join(' | ')
const written = () => visibleText(document.body).filter((line) => !line.startsWith('Votre ratio de Sharpe')).join(' | ')
const statuses = () => screen.queryAllByRole('status').map((node) => node.textContent?.replace(/\s+/g, ' ').trim())
const card = (title: string) => visibleText(screen.getByText(title).closest('[class*="rounded"]') as HTMLElement).join(' | ')
const RETRY = 'Le serveur n’a pas répondu. Réessayez dans un instant.'

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = () => loaded() && screen.queryByText('Meilleures performances') !== null) {
  renderWithQuery(
    <MemoryRouter initialEntries={['/crypto']}>
      <Routes>
        <Route path="/crypto" element={<DashboardPage />} />
        <Route path="/intelligence" element={<p>Page intelligence</p>} />
      </Routes>
    </MemoryRouter>,
  )
  await until(ready)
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

describe('Poche crypto — une seule information par échec', () => {
  it('signale un tableau de bord indisponible dans la page, sans notification ni message technique', async () => {
    routes['GET /dashboard'] = failure
    await open(() => screen.queryByText('Impossible de charger le tableau de bord') !== null)
    await pause(1500)
    expect(toasts).toEqual([])
    expect(visibleText(document.body)).toEqual(['Impossible de charger le tableau de bord', RETRY, 'Réessayer'])
  })

  it('dit dans chaque panneau ce qui manque, sans notification ni impôt estimé au hasard', async () => {
    for (const route of PANELS) routes[route] = failure
    await open()
    await pause(1500)
    expect(toasts).toEqual([])
    expect(statuses()).toEqual(
      expect.arrayContaining([
        'Synthèse fiscale indisponible pour le moment : impôt non estimé.',
        'Allocation cible indisponible pour le moment.',
        'Répartition par plateforme indisponible pour le moment.',
        'Crowdfunding indisponible pour le moment.',
      ]),
    )
    expect(page()).not.toContain('PFU estimé')
  })

  it('garde le tableau quand la relecture d’une autre période échoue', async () => {
    await open()
    routes['GET /dashboard'] = failure
    fireEvent.click(screen.getByRole('button', { name: '7j' }))
    await until(() => statuses().some((text) => text?.startsWith('Actualisation impossible')))
    await pause(1500)
    expect(screen.getByText('Patrimoine Total')).toBeInTheDocument()
    expect(toasts).toEqual([])
  })

  it('garde le tableau quand une actualisation échoue', async () => {
    await open()
    routes['GET /dashboard'] = failure
    fireEvent.click(screen.getByRole('button', { name: /Actualiser/ }))
    await until(() => statuses().some((text) => text?.startsWith('Actualisation impossible')))
    await pause(1500)
    expect(screen.getByText('Patrimoine Total')).toBeInTheDocument()
    expect(toasts).toEqual([])
  })
})

describe('Poche crypto — mode masqué', () => {
  it('ne laisse voir aucun montant ni aucune quantité', async () => {
    localStorage.setItem('investai-privacy', 'true')
    await open()
    expect(page()).not.toMatch(/\d,\d\d €/)
    expect(page()).not.toMatch(/\d (ETH|USDC)/)
    expect(page()).not.toMatch(/dont \S+ en staking/i)
  })
})

describe('Poche crypto — écriture française', () => {
  it('écrit les nombres et les pluriels en français', async () => {
    await open()
    expect(written()).not.toMatch(/\d\.\d/)
    expect(written()).not.toMatch(/\d%/)
    expect(page()).not.toMatch(/actif \| s/)
    expect(card('Earn / Staking')).toContain('2 actifs')
  })

  it('n’affiche que des libellés français, au vouvoiement', async () => {
    await open()
    for (const label of ['Price Return', 'Total Return', 'Breakeven', 'Yield', 'Staked', 'Stress Tests', 'Rewards cumules', 'dividend', 'Définis ', ' tes ']) {
      expect(page()).not.toContain(label)
    }
    fireEvent.click(screen.getByRole('button', { name: /Personnaliser/ }))
    expect(page()).toContain('Personnaliser le tableau de bord')
    expect(page()).not.toContain('Top / Worst performers')
  })

  it('montre la quantité reçue ou placée plutôt qu’un montant nul', async () => {
    await open()
    const transactions = card('Transactions récentes')
    expect(transactions).not.toContain('+0,00 €')
    expect(transactions).toContain('+10 USDC')
    expect(transactions).toContain('500 USDC')
  })
})

describe('Poche crypto — fiscalité', () => {
  it('applique les taux annoncés par le serveur', async () => {
    await open()
    expect(screen.getByRole('button', { name: /^PFU \(31,4\s%\)$/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Barème progressif' }))
    expect(page()).toContain('18,6 %')
    expect(page()).not.toContain('17,2')
  })
})

describe('Poche crypto — navigation et cours', () => {
  it('mène l’analyse détaillée à sa page', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: /Voir plus/ }))
    expect(await screen.findByText('Page intelligence')).toBeInTheDocument()
  })

  it('ne dit pas les prix figés tant que le flux n’a jamais été connecté', async () => {
    await open()
    expect(page()).not.toContain('Prix figés')
  })

  it('recalcule la variation d’un indice avec le cours en direct', async () => {
    live.value = { prices: { BTC: { price: 70000 } }, connected: true }
    await open()
    expect(card('Bitcoin')).toMatch(/\+ ?67,67 %/)
  })
})
