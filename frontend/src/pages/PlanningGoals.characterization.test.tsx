import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, golden, openPlanning, pause, shown, snapshot as capture, until } from '@/test/planningHarness'
import { GOAL_ID, GOALS, NOW, goalsRoutes } from '@/test/planningFixtures'
import { chooseOption, reduceMotion } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/line', () => ({
  ResponsiveLine: ({ data }: { data: Array<{ id: string; data: unknown[] }> }) => (
    <p>{`Courbe : ${data.map((s) => `${s.id} ${s.data.length} points`).join(', ')}`}</p>
  ),
}))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const open = (ready: () => boolean = shown(GOALS[0].name)) => openPlanning('/goals', ready)
const snapshot = (container: HTMLElement) => capture(calls, toasts, container)

function goalButtons(name: string) {
  const title = screen.getByText(name).parentElement as HTMLElement
  return within(title).getAllByRole('button')
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(goalsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Objectifs — lecture', () => {
  it('liste les objectifs actifs et atteints', async () => {
    const container = await open()
    await golden('objectifs', snapshot(container))
  })

  it('accueille un compte sans objectif', async () => {
    routes['GET /goals'] = ok([])
    const container = await open(shown('Créer mon premier objectif'))
    const empty = snapshot(container)
    fireEvent.click(screen.getByRole('button', { name: /Créer mon premier objectif/ }))
    await until(shown('Définis un objectif financier, sa stratégie et son échéance.'))
    await golden('aucun_objectif', { empty, dialog: visibleText(screen.getByRole('dialog')) })
  })

  it('signale des objectifs indisponibles puis réessaie', async () => {
    routes['GET /goals'] = failure
    const container = await open(shown('Impossible de charger tes objectifs'))
    await pause(200)
    const failed = snapshot(container)
    routes['GET /goals'] = goalsRoutes()['GET /goals']
    calls.length = 0
    toasts.length = 0
    fireEvent.click(screen.getByRole('button', { name: /Réessayer/ }))
    await until(shown(GOALS[0].name))
    await golden('objectifs_indisponibles', { failed, retry: snapshot(container) })
  })
})

describe('Objectifs — projection', () => {
  it('déplie la projection et les scénarios d’un objectif', async () => {
    const container = await open()
    calls.length = 0
    fireEvent.click(goalButtons(GOALS[0].name)[0])
    await until(() => shown(/Courbe/)() && calls.length >= 1 && shown(/Contexte de marché/)())
    await golden('projection_objectif', snapshot(container))
  })

  it('relance la projection quand l’effort mensuel change', async () => {
    const container = await open()
    fireEvent.click(goalButtons(GOALS[0].name)[0])
    await until(() => shown(/Courbe/)() && shown(/Contexte de marché/)())
    calls.length = 0
    fireEvent.change(screen.getByLabelText(/Ton effort mensuel/), { target: { value: '1500' } })
    await until(() => calls.length > 0 && shown(/Projection avec 1/)())
    await golden('projection_dca', snapshot(container))
  })

  it('déplie un objectif d’épargne sans courbe', async () => {
    const container = await open()
    calls.length = 0
    fireEvent.click(goalButtons(GOALS[1].name)[0])
    await until(() => urls().some((u) => u.includes(GOALS[1].id)))
    await pause(200)
    await golden('projection_epargne', snapshot(container))
  })

  it('déplie un objectif dont la projection échoue', async () => {
    routes[`GET /goals/${GOAL_ID}/projection`] = failure
    const container = await open()
    calls.length = 0
    fireEvent.click(goalButtons(GOALS[0].name)[0])
    await until(() => calls.length > 0 && shown('Projection indisponible pour le moment.')())
    await pause(300)
    await golden('projection_indisponible', snapshot(container))
  })
})

describe('Objectifs — actions', () => {
  it('crée un objectif d’épargne', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: /Nouvel objectif/ }))
    const dialog = await screen.findByRole('dialog')
    chooseOption(within(dialog).getAllByRole('combobox')[0], 'Épargne de sécurité (liquidités, stablecoins)')
    fireEvent.change(within(dialog).getByLabelText('Nom'), { target: { value: 'Coussin voiture' } })
    fireEvent.change(within(dialog).getByLabelText('Montant cible (€)'), { target: { value: '4500' } })
    fireEvent.change(within(dialog).getByLabelText('Date limite'), { target: { value: '2027-09-30' } })
    const form = visibleText(dialog)
    calls.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => urls().includes('GET /goals') && toasts.length > 0)
    await golden('creation_objectif', { form, calls, toasts, dialogOpen: screen.queryByRole('dialog') !== null })
  })

  it('ne crée rien sans nom ni montant puis relaie le refus du serveur', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: /Nouvel objectif/ }))
    const dialog = await screen.findByRole('dialog')
    calls.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await pause(200)
    const empty = { calls: [...calls], toasts: [...toasts] }
    routes['POST /goals'] = () => ({ status: 422, data: { detail: 'La date limite doit être dans le futur' } })
    fireEvent.change(within(dialog).getByLabelText('Nom'), { target: { value: 'Voyage' } })
    fireEvent.change(within(dialog).getByLabelText('Montant cible (€)'), { target: { value: '3000' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('creation_refusee', { empty, refused: { calls, toasts, dialogOpen: screen.queryByRole('dialog') !== null } })
  })

  it('synchronise un objectif, avec succès puis en échec', async () => {
    await open()
    calls.length = 0
    fireEvent.click(goalButtons(GOALS[0].name)[1])
    await until(() => toasts.length > 0 && urls().includes('GET /goals'))
    const synced = { calls: [...calls], toasts: [...toasts] }
    calls.length = 0
    toasts.length = 0
    routes[`POST /goals/${GOAL_ID}/sync`] = failure
    fireEvent.click(goalButtons(GOALS[0].name)[1])
    await until(() => toasts.length > 0)
    await pause(300)
    await golden('synchronisation', { synced, failed: { calls, toasts } })
  })

  it('supprime un objectif après confirmation', async () => {
    await open()
    fireEvent.click(goalButtons(GOALS[0].name)[2])
    const dialog = await screen.findByRole('alertdialog')
    const confirm = visibleText(dialog)
    calls.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0 && urls().includes('GET /goals'))
    await golden('suppression_objectif', { confirm, calls, toasts })
  })
})
