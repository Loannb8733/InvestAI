import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import CalendarPage from '@/pages/CalendarPage'
import { http } from '@/shared/api/http'
import { CREATE_EMPTY_TITLE, NOW, PATCH, calendarRoutes } from '@/test/calendarFixtures'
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
const writes = () => calls.filter((c) => c.method !== 'GET')
const dialog = () => screen.getByRole('dialog')
const combobox = (index: number) => within(dialog()).getAllByRole('combobox')[index]
const field = (label: string) => within(dialog()).getByLabelText(label) as HTMLInputElement
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } })
const submit = (name: RegExp) => fireEvent.click(within(dialog()).getByRole('button', { name }))
const opened = () => screen.queryByRole('dialog') !== null

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/calendar/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function page() {
  renderWithQuery(<CalendarPage />)
  await until(() => screen.queryByText('Afficher les complétés') !== null && calls.some((c) => c.url === '/calendar/event-types'))
  calls.length = 0
}

async function form() {
  await page()
  fireEvent.click(screen.getAllByRole('button', { name: /Nouvel événement/ })[0])
  await screen.findByRole('dialog')
}

async function edit(title: string) {
  await page()
  const card = screen.getAllByText(title).at(-1)?.closest('.py-4') as HTMLElement
  fireEvent.click(within(card).getByRole('button', { name: "Modifier l'événement" }))
  await screen.findByRole('dialog')
}

const values = () => ({
  title: field('Titre *').value,
  date: field('Date *').value,
  amount: field('Montant').value,
  description: (within(dialog()).getByLabelText('Description') as HTMLTextAreaElement).value,
  recurring: within(dialog()).getByRole('checkbox').getAttribute('aria-checked'),
  selects: within(dialog()).getAllByRole('combobox').map((select) => select.textContent),
  labelled: ['Type *', 'Devise', 'Fréquence de récurrence'].map((label) => within(dialog()).queryAllByLabelText(label).length),
})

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

describe('Calendrier — création', () => {
  it('ouvre un formulaire vierge', async () => {
    await form()
    await golden('formulaire', { text: visibleText(dialog()), values: values() })
  })

  it('crée un dividende récurrent en dollars', async () => {
    await form()
    type('Titre *', 'Dividende AAPL')
    chooseOption(combobox(0), 'Dividende')
    type('Date *', '2026-11-15T09:00')
    type('Montant', '12.5')
    chooseOption(combobox(1), 'USD')
    type('Description', 'T4')
    fireEvent.click(within(dialog()).getByRole('checkbox'))
    chooseOption(combobox(2), 'Annuel')
    submit(/^Créer$/)
    await until(() => writes().length > 0 && toasts.length > 0 && !opened())
    await golden('creer', { calls: writes(), toasts })
  })

  it('crée un événement minimal', async () => {
    await form()
    type('Titre *', 'Rappel')
    type('Date *', '2026-10-30T08:00')
    submit(/^Créer$/)
    await until(() => writes().length > 0 && toasts.length > 0)
    await golden('creer_minimal', { calls: writes(), toasts })
  })

  it('signale une création refusée par la validation', async () => {
    routes['POST /calendar'] = () => ({ status: CREATE_EMPTY_TITLE.status, data: CREATE_EMPTY_TITLE.body })
    await form()
    type('Titre *', 'Rappel')
    type('Date *', '2026-10-30T08:00')
    submit(/^Créer$/)
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('creer_invalide', { toasts, open: opened() })
  })

  it('signale une création en échec', async () => {
    routes['POST /calendar'] = failure
    await form()
    type('Titre *', 'Rappel')
    type('Date *', '2026-10-30T08:00')
    submit(/^Créer$/)
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('creer_echec', { toasts, open: opened() })
  })

  it('ferme le formulaire sans rien envoyer', async () => {
    await form()
    type('Titre *', 'Brouillon')
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Annuler' }))
    await until(() => !opened())
    expect(writes()).toEqual([])
  })
})

describe('Calendrier — modification', () => {
  it('pré-remplit le formulaire d’un dividende', async () => {
    await edit('Dividende AAPL')
    await golden('modifier_formulaire', { text: visibleText(dialog()), values: values() })
  })

  it('pré-remplit le formulaire d’un loyer mensuel', async () => {
    await edit('Loyer T2')
    await golden('modifier_loyer_formulaire', { values: values() })
  })

  it('enregistre la modification', async () => {
    routes['PATCH /calendar/id0'] = ok(PATCH)
    await edit('Dividende AAPL')
    type('Titre *', 'Dividende Apple')
    type('Montant', '13')
    chooseOption(combobox(1), 'USD')
    submit(/Enregistrer/)
    await until(() => writes().length > 0 && toasts.length > 0 && !opened())
    await golden('modifier', { calls: writes(), toasts })
  })

  it('signale une modification refusée', async () => {
    routes['PATCH /calendar/id0'] = failure
    await edit('Dividende AAPL')
    submit(/Enregistrer/)
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('modification_refusee', { toasts, open: opened() })
  })
})
