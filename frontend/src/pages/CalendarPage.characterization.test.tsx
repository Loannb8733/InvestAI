import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import CalendarPage from '@/pages/CalendarPage'
import { http } from '@/shared/api/http'
import {
  NOW,
  PASSIVE_INCOME_EMPTY,
  SEED_TAX_AGAIN,
  SUMMARY_EMPTY,
  calendarRoutes,
} from '@/test/calendarFixtures'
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
const loaded = () =>
  ['GET /calendar', 'GET /calendar/summary', 'GET /calendar/upcoming', 'GET /calendar/passive-income', 'GET /predictions/events', 'GET /calendar/event-types'].every(
    (route) => called(route)(),
  )

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/calendar/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = () => loaded() && screen.queryByText('Afficher les complétés') !== null) {
  const view = renderWithQuery(<CalendarPage />)
  await until(ready)
  return view.container
}

async function act(change: () => void, ready: () => boolean) {
  calls.length = 0
  change()
  await until(ready)
  return [...calls]
}

const card = (title: string) => screen.getAllByText(title).at(-1)?.closest('.py-4') as HTMLElement
const upcoming = (title: string) => within(screen.getByText('Prochains événements (30 jours)').closest('[class*="rounded"]') as HTMLElement).getByText(title).closest('.border') as HTMLElement
const remove = async (title: string) => {
  fireEvent.click(within(card(title)).getByRole('button', { name: "Supprimer l'événement" }))
  return screen.findByRole('alertdialog')
}
const eventsList = () => {
  const text = visibleText(document.body)
  return text.slice(text.indexOf('Revenus uniquement') + 1)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(calendarRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Calendrier — lecture', () => {
  it('affiche le résumé, les revenus passifs, les événements marché et la liste', async () => {
    const container = await open()
    await golden('vue_complete', { calls, toasts, text: visibleText(container) })
  })

  it('invite à créer un premier événement', async () => {
    routes['GET /calendar'] = ok([])
    routes['GET /calendar/upcoming'] = ok([])
    routes['GET /calendar/summary'] = ok(SUMMARY_EMPTY)
    routes['GET /calendar/passive-income'] = ok(PASSIVE_INCOME_EMPTY)
    routes['GET /predictions/events'] = ok([])
    const container = await open(() => loaded() && screen.queryByText('Aucun événement') !== null)
    await golden('aucun_evenement', { toasts, text: visibleText(container) })
  })

  it('signale un calendrier indisponible', async () => {
    routes['GET /calendar'] = failure
    const container = await open(shown('Impossible de charger le calendrier'))
    await pause(1500)
    await golden('calendrier_indisponible', { toasts, text: visibleText(container) })
  })

  it('reste lisible sans résumé, revenus passifs, prochains événements ni événements marché', async () => {
    routes['GET /calendar/summary'] = failure
    routes['GET /calendar/passive-income'] = failure
    routes['GET /calendar/upcoming'] = failure
    routes['GET /predictions/events'] = failure
    routes['GET /calendar/event-types'] = failure
    const container = await open()
    await pause(1500)
    await golden('sections_indisponibles', { toasts, text: visibleText(container) })
  })

  it('affiche les événements complétés à la demande', async () => {
    await open()
    const requests = await act(() => fireEvent.click(screen.getByLabelText('Afficher les complétés')), () => count('GET /calendar') > 0)
    await golden('afficher_completes', { calls: requests, text: eventsList().slice(0, 12) })
  })

  it('filtre les revenus', async () => {
    await open()
    const requests = await act(() => fireEvent.click(screen.getByLabelText('Revenus uniquement')), () => count('GET /calendar') > 0)
    await golden('revenus_uniquement', { calls: requests, text: eventsList() })
  })
})

describe('Calendrier — gestion', () => {
  it('complète un événement de la liste', async () => {
    await open()
    const target = within(card('Loyer T2')).getByRole('button', { name: 'Marquer comme complété' })
    const requests = await act(() => fireEvent.click(target), () => writes().length > 0 && toasts.length > 0)
    await golden('completer', { calls: requests, toasts })
  })

  it('complète un prochain événement', async () => {
    await open()
    const target = within(upcoming('Dividende AAPL')).getByRole('button')
    const requests = await act(() => fireEvent.click(target), () => writes().length > 0 && toasts.length > 0)
    await golden('completer_prochain', { name: target.getAttribute('aria-label'), calls: requests, toasts })
  })

  it('signale une complétion refusée', async () => {
    routes['POST /calendar/id1/complete'] = failure
    await open()
    fireEvent.click(within(card('Loyer T2')).getByRole('button', { name: 'Marquer comme complété' }))
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('completion_refusee', { toasts })
  })

  it('demande confirmation puis supprime un événement', async () => {
    await open()
    const confirm = await remove('Point hebdo')
    const question = visibleText(confirm)
    const requests = await act(
      () => fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' })),
      () => writes().length > 0 && toasts.length > 0,
    )
    await golden('supprimer', { question, calls: requests, toasts })
  })

  it('ne supprime rien si la confirmation est refusée', async () => {
    await open()
    const confirm = await remove('Point hebdo')
    fireEvent.click(within(confirm).getByRole('button', { name: 'Annuler' }))
    await until(() => screen.queryByRole('alertdialog') === null)
    expect(writes()).toEqual([])
  })

  it('signale une suppression refusée', async () => {
    routes['DELETE /calendar/id3'] = failure
    await open()
    fireEvent.click(within(await remove('Point hebdo')).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('suppression_refusee', { toasts })
  })
})

describe('Calendrier — échéances fiscales', () => {
  const seed = () => fireEvent.click(screen.getByRole('button', { name: /Ajouter les échéances fiscales FR/ }))

  it('ajoute les échéances fiscales et relit le calendrier', async () => {
    await open()
    const requests = await act(seed, () => toasts.length > 0 && count('GET /calendar') > 0)
    await golden('echeances_fiscales', { calls: requests, toasts })
  })

  it('dit quand il n’y a aucune échéance à ajouter', async () => {
    routes['POST /calendar/seed-tax-events'] = ok(SEED_TAX_AGAIN)
    await open()
    await act(seed, () => toasts.length > 0)
    await golden('echeances_fiscales_deja_la', { toasts })
  })

  it('signale un ajout d’échéances en échec', async () => {
    routes['POST /calendar/seed-tax-events'] = failure
    await open()
    await act(seed, () => toasts.length > 0)
    await pause(200)
    await golden('echeances_fiscales_echec', { toasts })
  })
})
