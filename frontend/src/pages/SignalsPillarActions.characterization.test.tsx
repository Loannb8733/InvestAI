import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import MarketSignalsPillar from '@/features/signals/components/MarketSignalsPillar'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'
import { EMPTY_ANOMALIES_IMPACT, EMPTY_STRATEGY_MAP, EMPTY_TOP_ALPHA, NOW, signalsRoutes } from '@/test/signalsFixtures'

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

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/signals/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function tab(name: RegExp, ready: () => boolean) {
  const container = renderWithQuery(<MarketSignalsPillar />).container
  await until(called('GET /predictions/events'))
  calls.length = 0
  fireEvent.mouseDown(screen.getByRole('tab', { name }))
  await until(ready)
  return container
}

const alpha = (ready: () => boolean = called('GET /predictions/planned-orders')) => tab(/Signaux Alpha/, ready)
const anomalies = (ready: () => boolean = called('GET /smart-insights/anomalies-impact')) => tab(/Anomalies/, ready)

async function simulate(row: string, amount: string) {
  const line = screen.getAllByText(row).map((cell) => cell.closest('tr')).find((tr) => tr !== null) as HTMLElement
  fireEvent.click(line.querySelector('button') as HTMLElement)
  fireEvent.change(await screen.findByLabelText('Montant (€)'), { target: { value: amount } })
  fireEvent.click(screen.getAllByRole('button', { name: 'Simuler' }).at(-1) as HTMLElement)
  await until(called('GET /predictions/validate-signal'))
}

const dialog = () => visibleText(screen.getByRole('dialog'))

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

describe('Marché & Signaux — signaux alpha', () => {
  it('affiche le meilleur alpha et la lecture alpha × cycle', async () => {
    const container = await alpha()
    await golden('vue_alpha', { calls, toasts, text: visibleText(container) })
  })

  it('n’a aucun signal sans actif', async () => {
    routes['GET /predictions/top-alpha'] = ok(EMPTY_TOP_ALPHA)
    routes['GET /predictions/strategy-map'] = ok(EMPTY_STRATEGY_MAP)
    const container = await alpha(called('GET /predictions/strategy-map'))
    await pause(200)
    await golden('alpha_vide', { toasts, text: visibleText(container) })
  })

  it('signale des signaux alpha indisponibles', async () => {
    routes['GET /predictions/top-alpha'] = failure
    routes['GET /predictions/strategy-map'] = failure
    const container = await alpha(called('GET /predictions/strategy-map'))
    await pause(1500)
    await golden('alpha_indisponible', { toasts, text: visibleText(container) })
  })

  it('simule un achat hypothétique sur une ligne', async () => {
    await alpha()
    await simulate('SOL', '250')
    await pause(100)
    await golden('simulation', { calls, toasts, dialog: dialog() })
  })

  it('signale une simulation impossible', async () => {
    routes['GET /predictions/validate-signal'] = failure
    await alpha()
    await simulate('SOL', '250')
    await pause(100)
    await golden('simulation_refusee', { toasts, dialog: dialog() })
  })

  it('refuse un montant invalide sans appeler le serveur', async () => {
    await alpha()
    const line = screen.getAllByText('SOL').map((cell) => cell.closest('tr')).find((tr) => tr !== null) as HTMLElement
    fireEvent.click(line.querySelector('button') as HTMLElement)
    fireEvent.change(await screen.findByLabelText('Montant (€)'), { target: { value: '-5' } })
    const submit = screen.getAllByRole('button', { name: 'Simuler' }).at(-1) as HTMLButtonElement
    await golden('montant_invalide', { disabled: submit.disabled, calls })
  })
})

describe('Marché & Signaux — anomalies', () => {
  it('chiffre l’impact des anomalies détectées', async () => {
    const container = await anomalies()
    await golden('vue_anomalies', { calls, toasts, text: visibleText(container) })
  })

  it('n’a aucune anomalie à montrer', async () => {
    routes['GET /smart-insights/anomalies-impact'] = ok(EMPTY_ANOMALIES_IMPACT)
    const container = await anomalies()
    await golden('aucune_anomalie', { toasts, text: visibleText(container) })
  })

  it('signale un impact des anomalies indisponible', async () => {
    routes['GET /smart-insights/anomalies-impact'] = failure
    const container = await anomalies()
    await pause(1500)
    await golden('anomalies_indisponibles', { toasts, text: visibleText(container) })
  })
})
