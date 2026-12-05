import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import DecisionsPillar from '@/features/decisions/components/DecisionsPillar'
import { http } from '@/shared/api/http'
import { NOW, decisionsRoutes } from '@/test/decisionsFixtures'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'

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
const writes = () => calls.filter((c) => c.method !== 'GET')
const button = (name: string | RegExp, index = 0) => screen.getAllByRole('button', { name })[index]

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/decisions/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = () => called('GET /strategies')() && called('GET /predictions/planned-orders')()) {
  const view = renderWithQuery(<DecisionsPillar />)
  await until(ready)
  return view.container
}

async function act(change: () => void, ready: () => boolean) {
  calls.length = 0
  change()
  await until(ready)
  return [...calls]
}

const expand = (name: string) => fireEvent.click(button(`Déplier le détail de ${name}`))

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(decisionsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Décisions — ordres planifiés', () => {
  it('affiche les ordres et les stratégies', async () => {
    const container = await open()
    await golden('vue_complete', { calls, toasts, text: visibleText(container) })
  })

  it('invite à planifier quand il n’y a aucun ordre', async () => {
    routes['GET /predictions/planned-orders'] = ok([])
    const container = await open()
    await golden('aucun_ordre', { toasts, text: visibleText(container).slice(0, 12) })
  })

  it('signale des ordres indisponibles', async () => {
    routes['GET /predictions/planned-orders'] = failure
    const container = await open(shown('Erreur lors du chargement des ordres planifiés'))
    await golden('ordres_indisponibles', { toasts, text: visibleText(container).slice(0, 12) })
  })

  it('marque un ordre exécuté', async () => {
    await open()
    const requests = await act(() => fireEvent.click(button(/Exécuté/)), called('GET /predictions/planned-orders'))
    await golden('ordre_execute', { calls: requests, toasts })
  })

  it('annule un ordre', async () => {
    await open()
    const requests = await act(() => fireEvent.click(button(/^Annuler$/, 1)), called('GET /predictions/planned-orders'))
    await golden('ordre_annule', { calls: requests, toasts })
  })

  it('signale un ordre impossible à mettre à jour', async () => {
    routes['PATCH /predictions/planned-orders/po1'] = failure
    await open()
    const requests = await act(() => fireEvent.click(button(/Exécuté/)), () => toasts.length > 0)
    await golden('ordre_refuse', { calls: requests, toasts })
  })
})

describe('Décisions — stratégies', () => {
  it('signale des stratégies indisponibles', async () => {
    routes['GET /strategies'] = failure
    const container = await open()
    await pause(1500)
    await golden('strategies_indisponibles', { toasts, text: visibleText(container) })
  })

  it('invite à simuler quand il n’y a aucune stratégie', async () => {
    routes['GET /strategies'] = ok([])
    const container = await open()
    const text = visibleText(container)
    await golden('aucune_strategie', { toasts, text: text.slice(text.indexOf('Stratégies programmées')) })
  })

  it('détaille une stratégie et mesure sa performance', async () => {
    const container = await open()
    calls.length = 0
    expand('DCA BTC/ETH')
    await until(shown(/Performance \(P&L\)/))
    const text = visibleText(container)
    const start = text.indexOf('DCA BTC/ETH')
    await golden('detail_performance', { calls, text: text.slice(start, text.indexOf('Vide', start)) })
  })

  it('signale une performance indisponible', async () => {
    routes['GET /strategies/id6/performance'] = failure
    await open()
    expand('DCA BTC/ETH')
    await until(shown('Performance indisponible pour cette stratégie.'))
    await golden('performance_indisponible', { toasts })
  })

  it('détaille une ancienne suggestion active et sa performance', async () => {
    const container = await open()
    expand('Conviction buy — BTC')
    await until(called('GET /strategies/id24/performance'))
    const text = visibleText(container)
    const start = text.indexOf('Conviction buy — BTC')
    await golden('ancienne_suggestion', { text: text.slice(start) })
  })

  it('archive une ancienne suggestion', async () => {
    await open()
    const requests = await act(() => fireEvent.click(button('Archiver la stratégie VCA Contrarian — 2 actifs')), () => writes().length > 0)
    await golden('archiver', { calls: requests, toasts })
  })

  it('supprime une stratégie programmée', async () => {
    await open()
    fireEvent.click(button('Supprimer la stratégie Vide'))
    const confirm = await screen.findByRole('alertdialog')
    const requests = await act(() => fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' })), () => writes().length > 0)
    await golden('supprimer', { calls: requests, toasts })
  })

  it('marque une échéance faite puis une autre ignorée', async () => {
    await open()
    expand('VCA SOL')
    const done = await act(() => fireEvent.click(button(/^Fait$/)), () => writes().length > 0)
    const skipped = await act(() => fireEvent.click(button(/^Ignorer$/, 1)), () => writes().length > 0)
    await golden('echeances', { done, skipped, toasts })
  })

  it('modifie le montant d’une échéance', async () => {
    await open()
    expand('VCA SOL')
    fireEvent.click(button('Saisir le montant'))
    const field = screen.getByRole('spinbutton')
    fireEvent.change(field, { target: { value: '55' } })
    const requests = await act(() => fireEvent.keyDown(field, { key: 'Enter' }), () => writes().length > 0)
    await golden('montant_echeance', { calls: requests, toasts })
  })

  it('signale une échéance impossible à mettre à jour', async () => {
    routes['PATCH /strategies/actions/id15'] = failure
    await open()
    expand('VCA SOL')
    await act(() => fireEvent.click(button(/^Fait$/)), () => toasts.length > 0)
    await golden('echeance_refusee', { toasts })
  })
})
