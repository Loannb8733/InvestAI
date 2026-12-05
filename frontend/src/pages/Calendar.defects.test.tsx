import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import CalendarPage from '@/pages/CalendarPage'
import { http } from '@/shared/api/http'
import { CREATE_EMPTY_TITLE, NOW, SEED_TAX_AGAIN, calendarRoutes } from '@/test/calendarFixtures'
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
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const writes = () => calls.filter((c) => c.method !== 'GET')
const dialog = () => screen.getByRole('dialog')
const field = (label: string) => within(dialog()).getByLabelText(label) as HTMLInputElement
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } })
const card = (title: string) => screen.getAllByText(title).at(-1)?.closest('.py-4') as HTMLElement
const upcoming = (title: string) =>
  within(screen.getByText('Prochains événements (30 jours)').closest('[class*="rounded"]') as HTMLElement)
    .getByText(title)
    .closest('.border') as HTMLElement
const RETRY = 'Le serveur n’a pas répondu. Réessayez dans un instant.'
const READ_ONLY = ['GET /calendar/event-types', 'GET /predictions/events']

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open() {
  renderWithQuery(<CalendarPage />)
  await until(() => screen.queryByText('Afficher les complétés') !== null && urls().includes('GET /calendar/event-types'))
  await pause(200)
  calls.length = 0
}

async function form() {
  await open()
  fireEvent.click(screen.getAllByRole('button', { name: /Nouvel événement/ })[0])
  await screen.findByRole('dialog')
}

async function edit(title: string) {
  await open()
  fireEvent.click(within(card(title)).getByRole('button', { name: "Modifier l'événement" }))
  await screen.findByRole('dialog')
}

async function submitted(name: RegExp) {
  fireEvent.click(within(dialog()).getByRole('button', { name }))
  await until(() => toasts.length > 0)
  await pause(200)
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
  process.env.TZ = 'UTC'
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Calendrier — une seule information par échec', () => {
  it('dit dans la page quelles sections manquent, sans notification, et bloque la création sans types', async () => {
    for (const route of ['summary', 'passive-income', 'upcoming', 'event-types']) routes[`GET /calendar/${route}`] = failure
    routes['GET /predictions/events'] = failure
    await open()
    await pause(1500)
    expect(toasts).toEqual([])
    expect(screen.getByRole('status').textContent).toBe(
      "Indisponible pour le moment : résumé, revenus passifs, prochains événements, événements marché, types d'événements (création impossible).",
    )
    expect(screen.getByRole('button', { name: /Nouvel événement/ }).hasAttribute('disabled')).toBe(true)
    expect(within(card('Point hebdo')).queryByText('Rappel')).toBeNull()
  })

  it('ne notifie pas un calendrier indisponible déjà signalé dans la page', async () => {
    routes['GET /calendar'] = failure
    renderWithQuery(<CalendarPage />)
    await until(() => screen.queryByText('Impossible de charger le calendrier') !== null)
    await pause(1500)
    expect(toasts).toEqual([])
  })

  it('une complétion refusée donne un seul toast', async () => {
    routes['POST /calendar/id1/complete'] = failure
    await open()
    fireEvent.click(within(card('Loyer T2')).getByRole('button', { name: 'Marquer comme complété' }))
    await until(() => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Événement non complété', description: RETRY }])
  })

  it('montre le message de validation du serveur', async () => {
    routes['POST /calendar'] = () => ({ status: CREATE_EMPTY_TITLE.status, data: CREATE_EMPTY_TITLE.body })
    await form()
    type('Titre *', 'Rappel')
    type('Date *', '2026-10-30T08:00')
    await submitted(/^Créer$/)
    expect(toasts).toEqual([
      { variant: 'destructive', title: 'Événement non créé', description: 'String should have at least 1 character' },
    ])
  })

  it('dit qu’il n’y a aucune échéance à ajouter avec le message du serveur', async () => {
    routes['POST /calendar/seed-tax-events'] = ok(SEED_TAX_AGAIN)
    await open()
    fireEvent.click(screen.getByRole('button', { name: /Ajouter les échéances fiscales FR/ }))
    await until(() => toasts.length > 0)
    expect(toasts).toEqual([{ title: SEED_TAX_AGAIN.message }])
  })
})

describe('Calendrier — affichage', () => {
  it('affiche un montant nul comme un montant', async () => {
    await open()
    expect(visibleText(card('Échéance nulle'))).toContain('0,00 €')
    expect(visibleText(card('Échéance nulle'))).not.toContain('0')
    expect(visibleText(upcoming('Échéance nulle'))).toEqual(['Échéance nulle', 'mar. 20 oct. 2026', '0,00 €'])
  })

  it('affiche le type d’un événement sans montant', async () => {
    await open()
    expect(within(card('Point hebdo')).getByText('Rappel')).toBeTruthy()
  })

  it('nomme le bouton qui complète un prochain événement', async () => {
    await open()
    expect(within(upcoming('Dividende AAPL')).getByRole('button', { name: 'Marquer comme complété' })).toBeTruthy()
  })

  it('marque en toutes lettres un événement complété', async () => {
    await open()
    fireEvent.click(screen.getByLabelText('Afficher les complétés'))
    await until(() => screen.queryByText('Complété') !== null)
    expect(within(card('Loyer T2')).getByText('Complété')).toBeTruthy()
  })

  it('nomme les catégories d’événements marché et distingue crypto et macro', async () => {
    await open()
    expect(screen.queryByText('fiscal')).toBeNull()
    expect(screen.getAllByText('Fiscal')).toHaveLength(5)
    const dot = (label: string) => screen.getByText(label).querySelector('div')?.className
    expect(dot('Crypto')).not.toBe(dot('Macro'))
  })

  it('ne répète pas la note des devises non converties', async () => {
    await open()
    expect(screen.getAllByText(/non comptés/)).toHaveLength(1)
  })

  it('ne relit ni les types ni les événements marché après une mutation', async () => {
    await open()
    fireEvent.click(within(card('Loyer T2')).getByRole('button', { name: 'Marquer comme complété' }))
    await until(() => toasts.length > 0 && urls().includes('GET /calendar'))
    expect(urls().filter((url) => READ_ONLY.includes(url))).toEqual([])
  })
})

describe('Calendrier — suppression et formulaire', () => {
  it('confirme la suppression dans une fenêtre de l’application', async () => {
    const confirm = vi.spyOn(window, 'confirm')
    await open()
    fireEvent.click(within(card('Point hebdo')).getByRole('button', { name: "Supprimer l'événement" }))
    const question = await screen.findByRole('alertdialog')
    expect(confirm).not.toHaveBeenCalled()
    fireEvent.click(within(question).getByRole('button', { name: 'Supprimer' }))
    await until(() => writes().length > 0)
    expect(writes().map((c) => `${c.method} ${c.url}`)).toEqual(['DELETE /calendar/id3'])
  })

  it('relie les libellés Type, Devise et Fréquence à leurs listes', async () => {
    await form()
    for (const label of ['Type *', 'Devise', 'Fréquence de récurrence']) {
      expect(field(label).getAttribute('role')).toBe('combobox')
    }
  })

  it('refuse un titre fait d’espaces sans rien envoyer', async () => {
    await form()
    type('Titre *', '   ')
    type('Date *', '2026-10-30T08:00')
    fireEvent.click(within(dialog()).getByRole('button', { name: /^Créer$/ }))
    await pause(300)
    expect(writes()).toEqual([])
    expect(within(dialog()).getByRole('alert').textContent).toBe('Le titre est obligatoire.')
  })

  it('ne propose la fréquence que pour un événement récurrent', async () => {
    await form()
    expect(field('Fréquence de récurrence').hasAttribute('disabled')).toBe(true)
    fireEvent.click(within(dialog()).getByRole('checkbox'))
    expect(field('Fréquence de récurrence').hasAttribute('disabled')).toBe(false)
  })

  it('retrouve la fréquence mensuelle d’un loyer', async () => {
    await edit('Loyer T2')
    expect(field('Fréquence de récurrence').textContent).toBe('Mensuel')
  })

  it('efface la description et le montant vidés', async () => {
    await edit('Dividende AAPL')
    type('Description', '')
    type('Montant', '')
    await submitted(/Enregistrer/)
    expect(writes()[0].body).toMatchObject({ description: null, amount: null })
  })

  it('lit et renvoie la date dans le fuseau de l’utilisateur', async () => {
    process.env.TZ = 'Europe/Paris'
    await edit('Dividende AAPL')
    expect(field('Date *').value).toBe('2026-11-15T10:00')
    await submitted(/Enregistrer/)
    expect(writes()[0].body).toMatchObject({ event_date: '2026-11-15T09:00:00.000Z' })
  })
})
