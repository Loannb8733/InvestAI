import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import RiskPerformancePillar from '@/features/analytics/components/RiskPerformancePillar'
import { http } from '@/shared/api/http'
import { NOW, analyticsRoutes } from '@/test/analyticsFixtures'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { chooseOption, reduceMotion, renderWithQuery } from '@/test/render'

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
const refused = (detail: string) => () => ({ status: 400, data: { detail } })
const count = (route: string) => calls.filter((c) => `${c.method} ${c.url}` === route).length
const called = (route: string) => () => count(route) > 0
const shown = (text: string | RegExp) => () => screen.queryByText(text) !== null
const lastCall = (route: string) => calls.filter((c) => `${c.method} ${c.url}` === route).at(-1)
const button = (name: string | RegExp, index = 0) => screen.getAllByRole('button', { name })[index]
const page = () => visibleText(document.body).join(' ')

const ANNEXES = [
  'GET /analytics/diversification',
  'GET /analytics/correlation',
  'GET /analytics/performance',
  'GET /analytics/monte-carlo',
  'GET /analytics/xirr',
  'GET /analytics/stress-test',
  'GET /analytics/beta',
  'GET /dashboard/historical-data',
]

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = called('GET /analytics/beta')) {
  renderWithQuery(<RiskPerformancePillar />)
  await until(ready)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(analyticsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Risque & Performance — une seule information par échec', () => {
  it('liste les analyses annexes en échec sans aucune notification, et les relance', async () => {
    for (const route of ANNEXES) routes[route] = failure
    await open(shown(/Analyses indisponibles/))
    await until(() => ANNEXES.slice(0, 7).every((route) => count(route) === 2))
    expect(toasts).toEqual([])
    expect(page()).toContain('corrélations, XIRR, Monte Carlo, stress tests, bêta')
    expect(page()).toContain('Indisponible pour le moment')
    expect(page()).not.toContain('Pas assez de données')
    calls.length = 0
    fireEvent.click(button('Relancer ces analyses'))
    await until(called('GET /analytics/xirr'))
  })

  it('ne notifie pas l’échec des analyses principales, déjà affiché dans la page', async () => {
    routes['GET /analytics'] = failure
    await open(shown('Erreur de chargement'))
    expect(toasts).toEqual([])
  })

  it('ne notifie pas l’échec du score de santé, déjà affiché dans sa carte', async () => {
    routes['GET /smart-insights/health'] = failure
    await open(shown('Erreur lors du chargement du score de santé'))
    expect(toasts).toEqual([])
  })

  it('explique dans la carte pourquoi le rééquilibrage est refusé', async () => {
    routes['POST /analytics/rebalance'] = refused('Les poids cibles doivent sommer à 100% (actuellement 98.0%)')
    await open()
    fireEvent.click(button('Générer les ordres de rééquilibrage'))
    await until(shown(/actuellement 98.0%/))
    expect(toasts).toEqual([])
  })

  it('notifie une seule fois un ordre MPT refusé, avec la raison du serveur', async () => {
    routes['POST /predictions/planned-orders'] = refused('Ordre déjà planifié pour AAPL')
    await open()
    fireEvent.click(button('Planifier', 1))
    await until(() => toasts.length > 0)
    expect(toasts).toEqual([
      { title: "Impossible de planifier l'ordre AAPL", description: 'Ordre déjà planifié pour AAPL', variant: 'destructive' },
    ])
  })
})

describe('Risque & Performance — périmètre', () => {
  it('ne propose que les portefeuilles analysables et optimise celui choisi', async () => {
    await open()
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Portefeuille analysé' }), { key: 'Enter' })
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Tous les portefeuilles',
      'Crypto',
      'Bourse',
    ])
    calls.length = 0
    fireEvent.keyDown(screen.getByRole('option', { name: 'Crypto' }), { key: 'Enter' })
    await until(() => called('GET /analytics/optimize')() && called('GET /analytics/xirr')())
    expect(lastCall('GET /analytics/optimize')?.params).toMatchObject({ portfolio_id: 'p1' })
    expect(lastCall('GET /analytics/xirr')?.params).toEqual({ portfolio_id: 'p1' })
    fireEvent.click(button('Générer les ordres de rééquilibrage'))
    await until(called('POST /analytics/rebalance'))
    expect(lastCall('POST /analytics/rebalance')?.params).toEqual({ portfolio_id: 'p1' })
  })

  it('dit que l’optimisation reste sur trente jours quand la période est plus courte', async () => {
    await open()
    calls.length = 0
    chooseOption(screen.getByRole('combobox', { name: "Période d'analyse" }), '7 jours')
    await until(called('GET /smart-insights/health'))
    expect(page()).toContain("Calculé sur 30 jours, minimum requis pour l'optimisation")
  })
})

describe('Risque & Performance — présentation française', () => {
  it('écrit les nombres à la française', async () => {
    await open(called('GET /analytics/monte-carlo'))
    await until(shown(/simulations sur/))
    const text = page()
    expect(text).toMatch(/Volatilité 3,1\s% Faible Sharpe -2,83/)
    expect(text).toMatch(/Max Drawdown -2,4\s% Calmar : -0,85/)
    expect(text).toMatch(/AAPL 88,7\s% \+82,5\s%/)
    expect(text).toMatch(/BTC \/ ETH 0,94/)
    expect(text).toMatch(/5\s000 simulations/)
    for (const english of ['3.1', '-2.83', '88.7', '0.94', '5,000']) expect(text).not.toContain(english)
  })

  it('traduit les libellés du serveur et n’affiche plus d’échappement brut', async () => {
    await open(called('GET /analytics/correlation'))
    await until(shown('Fortement corrélés (risque de concentration)'))
    const text = page()
    expect(text).not.toContain('\\u2014')
    for (const raw of ['poor', 'price_drop', 'price_spike', 'anomaly', 'opportunity']) expect(text).not.toContain(raw)
    expect(text).toContain('Faible')
    expect(text).toContain('Anomalie')
    expect(text).toContain('Baisse anormale')
  })

  it('exporte un CSV lisible par un tableur français', async () => {
    const blobs: Blob[] = []
    vi.spyOn(window.URL, 'createObjectURL').mockImplementation((blob) => {
      blobs.push(blob as Blob)
      return 'blob:faux'
    })
    vi.spyOn(window.URL, 'revokeObjectURL').mockImplementation(() => {})
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await open()
    fireEvent.click(button(/CSV/))
    const [header, first, , , last] = (await blobs[0].text()).replace('﻿', '').split('\n')
    expect(header.split(';')).toHaveLength(10)
    expect(first).toMatch(/^BTC;Crypto;\d+,\d{2};/)
    expect(last).toMatch(/^AAPL;Actions;/)
    expect(first).not.toContain('.')
  })
})
