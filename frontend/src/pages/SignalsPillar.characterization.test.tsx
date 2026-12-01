import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import MarketSignalsPillar from '@/features/signals/components/MarketSignalsPillar'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { chooseOption, reduceMotion, renderWithQuery } from '@/test/render'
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

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/signals/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = called('GET /predictions/events')) {
  const view = renderWithQuery(<MarketSignalsPillar />)
  await until(ready)
  return view.container
}

async function projections() {
  const container = await open()
  fireEvent.mouseDown(screen.getByRole('tab', { name: /Projections/ }))
  await until(shown('Précision du modèle'))
  return container
}

async function after(change: () => void, ready: () => boolean) {
  calls.length = 0
  change()
  await until(ready)
  return [...calls]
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

describe('Marché & Signaux — cycle et contexte', () => {
  it('affiche le cycle de marché par défaut', async () => {
    const container = await open()
    await golden('vue_cycle', { calls, toasts, text: visibleText(container) })
  })

  it('signale un sentiment indisponible', async () => {
    routes['GET /predictions/sentiment'] = failure
    const container = await open()
    await golden('sentiment_indisponible', { toasts, text: visibleText(container) })
  })

  it('signale un cycle de marché indisponible', async () => {
    routes['GET /predictions/market-cycle'] = failure
    const container = await open()
    await golden('cycle_indisponible', { toasts, text: visibleText(container) })
  })

  it('signale des événements indisponibles', async () => {
    routes['GET /predictions/events'] = failure
    const container = await open(called('GET /predictions/market-cycle'))
    await pause(300)
    await golden('evenements_indisponibles', { toasts, text: visibleText(container) })
  })

  it('signale des anomalies de prix indisponibles', async () => {
    routes['GET /predictions/anomalies'] = failure
    const container = await open()
    await pause(300)
    await golden('anomalies_prix_indisponibles', { toasts, text: visibleText(container) })
  })
})

describe('Marché & Signaux — projections', () => {
  it('affiche les projections par actif', async () => {
    const container = await projections()
    await golden('vue_projections', { toasts, text: visibleText(container) })
  })

  it('projette sur trente jours', async () => {
    await projections()
    const combobox = screen.getAllByRole('combobox')[0]
    const requests = await after(() => chooseOption(combobox, '30j — Tendance'), called('GET /predictions/backtest'))
    await golden('horizon_30j', { calls: requests, text: visibleText(document.body).slice(0, 40) })
  })

  it('détaille un actif choisi dans la liste', async () => {
    await projections()
    const row = screen.getAllByText('BTC').map((cell) => cell.closest('tr')).find((tr) => tr !== null)
    const requests = await after(() => fireEvent.click(row as HTMLElement), called('GET /predictions/track-record/BTC'))
    const text = visibleText(document.body)
    const start = text.findIndex((line) => /réalité/i.test(line))
    await golden('detail_actif', { calls: requests, detail: text.slice(Math.max(0, start - 20), start + 30) })
  })

  it('déroule le rapport de précision du modèle', async () => {
    await projections()
    fireEvent.click(screen.getByRole('button', { name: /Précision du modèle/ }))
    await pause(100)
    const text = visibleText(document.body)
    const start = text.indexOf('Précision du modèle')
    await golden('precision_modele', { text: text.slice(start, start + 80) })
  })

  it('signale des prévisions indisponibles', async () => {
    routes['GET /predictions/portfolio'] = failure
    const container = await open(called('GET /predictions/events'))
    fireEvent.mouseDown(screen.getByRole('tab', { name: /Projections/ }))
    await pause(300)
    await golden('previsions_indisponibles', { toasts, text: visibleText(container) })
  })

  it('n’a rien à projeter sans actif', async () => {
    routes['GET /predictions/portfolio'] = ok(EMPTY_PORTFOLIO)
    const container = await open()
    fireEvent.mouseDown(screen.getByRole('tab', { name: /Projections/ }))
    await pause(300)
    await golden('aucun_actif', { toasts, text: visibleText(container) })
  })
})
