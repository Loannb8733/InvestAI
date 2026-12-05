import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import AlertsPage from '@/pages/AlertsPage'
import { http } from '@/shared/api/http'
import { CREATE_ZERO_THRESHOLD, NOW, TELEGRAM_PROFILE, TELEGRAM_TEST_REFUSED, alertsRoutes } from '@/test/alertsFixtures'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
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
const count = (route: string) => calls.filter((c) => `${c.method} ${c.url}` === route).length
const called = (route: string) => () => count(route) > 0
const shown = (text: string | RegExp) => () => screen.queryByText(text) !== null
const page = () => visibleText(document.body).join(' ')
const dialog = () => screen.getByRole('dialog')
const row = (name: string) => screen.getByText(name).closest('tr') as HTMLElement
const loaded = () => called('GET /alerts')() && called('GET /alerts/conditions')() && called('GET /alerts/summary')()
const RETRY = 'Le serveur n’a pas répondu. Réessayez dans un instant.'

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = () => loaded() && screen.queryByText('Mes alertes') !== null) {
  renderWithQuery(<AlertsPage />)
  await until(ready)
  calls.length = 0
}

async function form() {
  await open(() => loaded() && called('GET /assets')() && screen.queryByText('Mes alertes') !== null)
  fireEvent.click(screen.getByRole('button', { name: /Nouvelle alerte/ }))
  await screen.findByRole('dialog')
}

async function priceAlert(value: string) {
  await form()
  fireEvent.change(within(dialog()).getByLabelText("Nom de l'alerte"), { target: { value: 'BTC haut' } })
  chooseOption(within(dialog()).getByLabelText('Condition'), 'Prix supérieur à')
  chooseOption(within(dialog()).getByLabelText('Actif'), 'BTC - Bitcoin')
  fireEvent.change(within(dialog()).getByLabelText('Seuil'), { target: { value } })
  fireEvent.click(within(dialog()).getByRole('button', { name: /^Créer$/ }))
  await until(() => toasts.length > 0)
  await pause(200)
}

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

describe('Alertes — une seule information par échec', () => {
  it('ne notifie pas des alertes indisponibles déjà signalées dans la page', async () => {
    routes['GET /alerts'] = failure
    await open(shown('Impossible de charger les alertes'))
    await pause(1500)
    expect(toasts).toEqual([])
  })

  it('dit quand le résumé et les types d’alertes manquent, sans toast', async () => {
    routes['GET /alerts/conditions'] = failure
    routes['GET /alerts/summary'] = failure
    await open(() => loaded() && screen.queryByText('Résumé indisponible.') !== null)
    await pause(1500)
    expect(toasts).toEqual([])
    expect(page()).toContain("Impossible de charger les types d'alertes.")
    expect((screen.getByRole('button', { name: /Nouvelle alerte/ }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('signale une modification, une suppression et une vérification refusées une seule fois', async () => {
    routes['PATCH /alerts/id1'] = failure
    routes['DELETE /alerts/id3'] = failure
    routes['POST /alerts/check'] = failure
    await open()
    fireEvent.click(within(row('BTC haut')).getByTitle('Désactiver'))
    await until(() => toasts.length === 1)
    fireEvent.click(within(row('ETH bas')).getByRole('button', { name: "Supprimer l'alerte" }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length === 2)
    fireEvent.click(screen.getByRole('button', { name: /Vérifier/ }))
    await until(() => toasts.length === 3)
    await pause(200)
    expect(toasts).toEqual([
      { variant: 'destructive', title: 'Alerte non modifiée', description: RETRY },
      { variant: 'destructive', title: 'Alerte non supprimée', description: RETRY },
      { variant: 'destructive', title: 'Vérification impossible', description: RETRY },
    ])
  })

  it('montre le message de validation du serveur à la création', async () => {
    routes['POST /alerts'] = () => ({ status: CREATE_ZERO_THRESHOLD.status, data: CREATE_ZERO_THRESHOLD.body })
    await priceAlert('0.001')
    expect(toasts).toEqual([
      { variant: 'destructive', title: 'Alerte non créée', description: 'Le seuil doit être supérieur à 0 pour cette condition' },
    ])
  })

  it('signale une création en échec une seule fois', async () => {
    routes['POST /alerts'] = failure
    await priceAlert('50000')
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Alerte non créée', description: RETRY }])
  })

  it('explique un test Telegram refusé', async () => {
    routes['GET /auth/me'] = ok(TELEGRAM_PROFILE)
    routes['POST /notifications/telegram/test'] = () => ({ status: TELEGRAM_TEST_REFUSED.status, data: TELEGRAM_TEST_REFUSED.body })
    await open(() => loaded() && screen.queryByText('Envoyer un test') !== null)
    fireEvent.click(screen.getByRole('button', { name: /Envoyer un test/ }))
    await until(() => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([
      { variant: 'destructive', title: 'Test Telegram non envoyé', description: "Échec de l'envoi. Vérifiez votre chat_id Telegram." },
    ])
  })
})

describe('Alertes — lecture', () => {
  it('écrit les seuils de portefeuille dans leur unité', async () => {
    await open()
    expect(visibleText(row('Dérive'))).toContain('10 pts')
    expect(visibleText(row('Concentration'))).toContain('0,3')
    expect(visibleText(row('Repli')).join(' ')).toMatch(/5\s%/)
    for (const name of ['Dérive', 'Concentration', 'Repli']) expect(visibleText(row(name)).join(' ')).not.toContain('€')
  })

  it('écrit les pourcentages et les compteurs en français', async () => {
    await open()
    expect(visibleText(row('DOGE jour')).join(' ')).toMatch(/5\s%/)
    expect(visibleText(row('BTC risque')).join(' ')).toMatch(/Auto \(>\s20\s%\)/)
    expect(visibleText(row('BTC haut'))).not.toContain('x')
    fireEvent.click(screen.getByRole('button', { name: /Vérifier/ }))
    await until(() => toasts.length > 0)
    expect(toasts).toEqual([{ title: '7 alertes déclenchées' }])
  })

  it('affiche l’aide Telegram avec ses accents', async () => {
    await open()
    expect(page()).toContain('Envoyez un message à')
    expect(page()).not.toContain(String.fromCharCode(92))
  })

  it('vouvoie dans l’état vide', async () => {
    routes['GET /alerts'] = ok([])
    await open()
    expect(page()).toContain('Créez une première alerte')
  })

  it('ne relit que la liste et le résumé après une modification', async () => {
    await open()
    fireEvent.click(within(row('BTC haut')).getByTitle('Désactiver'))
    await until(() => toasts.length > 0)
    await pause(300)
    expect(count('GET /alerts/summary')).toBe(1)
    expect(count('GET /alerts/conditions')).toBe(0)
  })
})

describe('Alertes — formulaire', () => {
  it('relie chaque libellé à son champ', async () => {
    await form()
    const fields = within(dialog())
    for (const label of ['Condition', 'Actif', 'Devise']) expect(fields.getByLabelText(label).getAttribute('role')).toBe('combobox')
  })

  it('ne propose que des devises pour une alerte de prix', async () => {
    await form()
    fireEvent.keyDown(within(dialog()).getByLabelText('Devise'), { key: 'Enter' })
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['EUR', 'USD'])
  })
})
