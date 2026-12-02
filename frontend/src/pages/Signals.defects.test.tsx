import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import MarketSignalsPillar from '@/features/signals/components/MarketSignalsPillar'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'
import { EMPTY_PORTFOLIO, NOW, signalsRoutes } from '@/test/signalsFixtures'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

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
const count = (route: string) => calls.filter((c) => `${c.method} ${c.url}` === route).length
const called = (route: string) => () => count(route) > 0
const shown = (text: string | RegExp) => () => screen.queryByText(text) !== null
const page = () => visibleText(document.body).join(' ')

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = called('GET /predictions/events')) {
  renderWithQuery(<MarketSignalsPillar />)
  await until(ready)
}

async function tab(name: RegExp, ready: () => boolean) {
  await open()
  fireEvent.mouseDown(screen.getByRole('tab', { name }))
  await until(ready)
}

async function simulate(row: string, amount: string) {
  const line = screen.getAllByText(row).map((cell) => cell.closest('tr')).find((tr) => tr !== null) as HTMLElement
  fireEvent.click(line.querySelector('button') as HTMLElement)
  fireEvent.change(await screen.findByLabelText('Montant (€)'), { target: { value: amount } })
  fireEvent.click(screen.getAllByRole('button', { name: 'Simuler' }).at(-1) as HTMLElement)
  await until(called('GET /predictions/validate-signal'))
  await pause(100)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(signalsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Marché & Signaux — une seule information par échec', () => {
  it('ne notifie aucun échec du cycle, déjà affiché dans la page', async () => {
    for (const route of ['GET /predictions/sentiment', 'GET /predictions/market-cycle', 'GET /predictions/events']) {
      routes[route] = failure
    }
    await open(shown('Impossible de charger les événements de marché'))
    expect(toasts).toEqual([])
    expect(page()).toContain('Impossible de charger le sentiment')
    expect(page()).toContain("Impossible de charger l'analyse de cycle")
    expect(page()).not.toContain('Aucun événement de marché à venir')
  })

  it('signale des prévisions indisponibles au lieu d’un portefeuille vide, et les relance', async () => {
    routes['GET /predictions/portfolio'] = failure
    await tab(/Projections/, shown('Impossible de charger les projections'))
    expect(toasts).toEqual([])
    expect(page()).not.toContain('Pas encore de projection')
    routes['GET /predictions/portfolio'] = signalsRoutes()['GET /predictions/portfolio']
    calls.length = 0
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await until(shown('Projections par actif'))
  })

  it('signale des signaux alpha indisponibles au lieu d’une absence d’actifs', async () => {
    routes['GET /predictions/top-alpha'] = failure
    routes['GET /predictions/strategy-map'] = failure
    await tab(/Signaux Alpha/, shown('Impossible de charger la lecture Alpha × Cycle'))
    expect(toasts).toEqual([])
    expect(page()).toContain('Impossible de charger les signaux alpha')
    expect(page()).not.toContain('Aucun actif risqué détecté')
  })

  it('explique une simulation refusée dans la fenêtre, sans notification', async () => {
    routes['GET /predictions/validate-signal'] = () => ({ status: 400, data: { detail: 'Montant hors limites' } })
    await tab(/Signaux Alpha/, called('GET /predictions/planned-orders'))
    await simulate('SOL', '250')
    expect(toasts).toEqual([])
    expect(visibleText(screen.getByRole('dialog'))).toContain('Montant hors limites')
  })

  it('ne charge plus les anomalies de prix, jamais affichées', async () => {
    await open()
    expect(count('GET /predictions/anomalies')).toBe(0)
  })
})

describe('Marché & Signaux — simulation et réalité', () => {
  it('simule l’actif choisi', async () => {
    await tab(/Signaux Alpha/, called('GET /predictions/planned-orders'))
    await simulate('SOL', '250')
    const dialog = visibleText(screen.getByRole('dialog')).join(' ')
    expect(dialog).toContain("Poids de SOL après l'achat simulé")
    expect(dialog).toMatch(/P\(\+\) : \d+,\d\s%/)
  })

  it('dit qu’aucune prévision passée n’est vérifiée quand la réalité est vide', async () => {
    routes['GET /predictions/track-record/BTC'] = ok({ symbol: 'BTC', records: [], summary: { total_checked: 0, avg_mape: null, direction_accuracy: null, ci_coverage: null } })
    await tab(/Projections/, shown('Projections par actif'))
    const row = screen.getAllByText('BTC').map((cell) => cell.closest('tr')).find((tr) => tr !== null) as HTMLElement
    fireEvent.click(row)
    await until(called('GET /predictions/track-record/BTC'))
    fireEvent.click(screen.getByRole('button', { name: /Afficher la réalité/ }))
    await until(shown('Aucune prévision passée vérifiée pour cet actif'))
  })
})

describe('Marché & Signaux — présentation française', () => {
  it('écrit les nombres et les libellés en français', async () => {
    await tab(/Signaux Alpha/, called('GET /predictions/planned-orders'))
    const alpha = page()
    expect(alpha).toMatch(/[+-]\d+,\d{2}\s% prédit à 7 jours/)
    expect(alpha).toContain('Actions')
    expect(alpha).toMatch(/\b(élevé|moyen|faible)\b/)
    for (const raw of ['% prédit à 7j', 'Régime:', 'stock']) expect(alpha).not.toContain(raw)
  })

  it('traduit gravité et type des anomalies', async () => {
    await tab(/Anomalies/, called('GET /smart-insights/anomalies-impact'))
    const text = page()
    for (const raw of ['price_drop', 'price_spike']) expect(text).not.toContain(raw)
    expect(text).toMatch(/Baisse anormale|Hausse anormale/)
  })

  it('vouvoie l’utilisateur sans portefeuille', async () => {
    routes['GET /predictions/portfolio'] = ok(EMPTY_PORTFOLIO)
    await tab(/Projections/, shown('Pas encore de projection'))
    expect(page()).toContain('Ajoutez des actifs à votre portefeuille')
  })
})
