import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import AlertsPage from '@/pages/AlertsPage'
import { http } from '@/shared/api/http'
import {
  ALERTS_AFTER_CHECK,
  NOW,
  SUMMARY_AFTER_CHECK,
  TELEGRAM_PROFILE,
  TELEGRAM_TEST_NOT_LINKED,
  TELEGRAM_TEST_REFUSED,
  alertsRoutes,
} from '@/test/alertsFixtures'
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
const loaded = () => called('GET /alerts')() && called('GET /alerts/conditions')() && called('GET /alerts/summary')()

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/alerts/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = () => loaded() && screen.queryByText('Mes alertes') !== null) {
  const view = renderWithQuery(<AlertsPage />)
  await until(ready)
  return view.container
}

async function act(change: () => void, ready: () => boolean) {
  calls.length = 0
  change()
  await until(ready)
  return [...calls]
}

const row = (name: string) => screen.getByText(name).closest('tr') as HTMLElement

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(alertsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Alertes — lecture', () => {
  it('affiche le résumé, les alertes, Telegram et les types d’alertes', async () => {
    const container = await open()
    await golden('vue_complete', { calls, toasts, text: visibleText(container) })
  })

  it('invite à créer une première alerte', async () => {
    routes['GET /alerts'] = ok([])
    routes['GET /alerts/summary'] = ok({ active_alerts: 0, total_alerts: 0, total_triggers: 0, triggered_today: 0 })
    const container = await open()
    const text = visibleText(container)
    await golden('aucune_alerte', { toasts, text: text.slice(0, text.indexOf('Notifications Telegram')) })
  })

  it('signale des alertes indisponibles', async () => {
    routes['GET /alerts'] = failure
    const container = await open(shown('Impossible de charger les alertes'))
    await pause(1500)
    await golden('alertes_indisponibles', { toasts, text: visibleText(container) })
  })

  it('reste lisible sans conditions ni résumé', async () => {
    routes['GET /alerts/conditions'] = failure
    routes['GET /alerts/summary'] = failure
    const container = await open()
    await pause(1500)
    const text = visibleText(container)
    await golden('conditions_et_resume_indisponibles', { toasts, text: text.slice(0, text.indexOf('Notifications Telegram')) })
  })
})

describe('Alertes — gestion', () => {
  it('désactive une alerte', async () => {
    await open()
    const requests = await act(() => fireEvent.click(within(row('BTC haut')).getByTitle('Désactiver')), () => writes().length > 0 && toasts.length > 0)
    await golden('desactiver', { calls: requests, toasts })
  })

  it('demande confirmation puis supprime une alerte', async () => {
    await open()
    fireEvent.click(within(row('ETH bas')).getByRole('button', { name: "Supprimer l'alerte" }))
    const confirm = await screen.findByRole('alertdialog')
    const question = visibleText(confirm)
    const requests = await act(() => fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' })), () => writes().length > 0 && toasts.length > 0)
    await golden('supprimer', { question, calls: requests, toasts })
  })

  it('signale une suppression refusée', async () => {
    routes['DELETE /alerts/id3'] = failure
    await open()
    fireEvent.click(within(row('ETH bas')).getByRole('button', { name: "Supprimer l'alerte" }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('suppression_refusee', { toasts })
  })

  it('signale une alerte impossible à modifier', async () => {
    routes['PATCH /alerts/id1'] = failure
    await open()
    fireEvent.click(within(row('BTC haut')).getByTitle('Désactiver'))
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('modification_refusee', { toasts })
  })

  it('vérifie les alertes et relit la liste', async () => {
    await open()
    routes['GET /alerts'] = ok(ALERTS_AFTER_CHECK)
    routes['GET /alerts/summary'] = ok(SUMMARY_AFTER_CHECK)
    const requests = await act(() => fireEvent.click(button(/Vérifier/)), () => called('GET /alerts')() && toasts.length > 0)
    await pause(200)
    const text = visibleText(document.body)
    await golden('verifier', { calls: requests, toasts, text: text.slice(text.indexOf('Total alertes'), text.indexOf('Notifications Telegram')) })
  })

  it('dit quand aucune alerte ne se déclenche', async () => {
    routes['POST /alerts/check'] = ok([])
    await open()
    await act(() => fireEvent.click(button(/Vérifier/)), () => toasts.length > 0)
    await golden('verifier_rien', { toasts })
  })

  it('signale une vérification en échec', async () => {
    routes['POST /alerts/check'] = failure
    await open()
    await act(() => fireEvent.click(button(/Vérifier/)), () => toasts.length > 0)
    await pause(200)
    await golden('verifier_echec', { toasts })
  })
})

describe('Alertes — Telegram', () => {
  it('enregistre le chat Telegram', async () => {
    await open()
    fireEvent.change(screen.getByLabelText('Chat ID Telegram'), { target: { value: '6504620108' } })
    fireEvent.click(screen.getByLabelText('Activer les notifications Telegram'))
    const requests = await act(() => fireEvent.click(button('Enregistrer')), () => writes().length > 0 && toasts.length > 0)
    await pause(200)
    await golden('telegram_enregistrer', { calls: requests, toasts })
  })

  it('refuse un chat ID non numérique', async () => {
    await open()
    fireEvent.change(screen.getByLabelText('Chat ID Telegram'), { target: { value: '@jeanne' } })
    const save = button('Enregistrer') as HTMLButtonElement
    const card = screen.getByText('Notifications Telegram').closest('[class*="rounded"]') as HTMLElement
    await golden('telegram_chat_invalide', { disabled: save.disabled, text: visibleText(card) })
  })

  it('envoie un message de test', async () => {
    routes['GET /auth/me'] = ok(TELEGRAM_PROFILE)
    await open(() => loaded() && screen.queryByText('Envoyer un test') !== null)
    const requests = await act(() => fireEvent.click(button(/Envoyer un test/)), () => writes().length > 0 && toasts.length > 0)
    await golden('telegram_test', { calls: requests, toasts })
  })

  it('signale un test refusé par Telegram', async () => {
    routes['GET /auth/me'] = ok(TELEGRAM_PROFILE)
    routes['POST /notifications/telegram/test'] = () => ({ status: TELEGRAM_TEST_REFUSED.status, data: TELEGRAM_TEST_REFUSED.body })
    await open(() => loaded() && screen.queryByText('Envoyer un test') !== null)
    await act(() => fireEvent.click(button(/Envoyer un test/)), () => toasts.length > 0)
    await pause(200)
    await golden('telegram_test_refuse', { toasts })
  })

  it('signale un compte non relié à Telegram', async () => {
    routes['GET /auth/me'] = ok(TELEGRAM_PROFILE)
    routes['POST /notifications/telegram/test'] = () => ({ status: TELEGRAM_TEST_NOT_LINKED.status, data: TELEGRAM_TEST_NOT_LINKED.body })
    await open(() => loaded() && screen.queryByText('Envoyer un test') !== null)
    await act(() => fireEvent.click(button(/Envoyer un test/)), () => toasts.length > 0)
    await pause(200)
    await golden('telegram_test_non_relie', { toasts })
  })
})
