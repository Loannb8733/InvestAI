import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { openPlanning, pause, shown, until } from '@/test/planningHarness'
import { GOALS, NOW, goalsRoutes } from '@/test/planningFixtures'
import { reduceMotion } from '@/test/render'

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
const [HOME] = GOALS
const text = (root: HTMLElement = document.body) => visibleText(root).join(' ')
const open = (ready: () => boolean = shown(HOME.name)) => openPlanning('/goals', ready)

async function openForm() {
  fireEvent.click(screen.getByRole('button', { name: /Nouvel objectif/ }))
  return screen.findByRole('dialog')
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

describe('Objectifs — création', () => {
  it('relaie un refus de création une seule fois', async () => {
    routes['POST /goals'] = () => ({ status: 422, data: { detail: 'La date limite doit être dans le futur' } })
    await open()
    const dialog = await openForm()
    fireEvent.change(within(dialog).getByLabelText('Nom'), { target: { value: 'Voyage' } })
    fireEvent.change(within(dialog).getByLabelText(/Montant cible/), { target: { value: '3000' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([
      { variant: 'destructive', title: 'Objectif non créé', description: 'La date limite doit être dans le futur' },
    ])
  })

  it('libelle les montants dans la devise de l’utilisateur', async () => {
    resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: { ...SIGNED_IN_USER, preferredCurrency: 'USD' } })
    await open()
    const dialog = await openForm()
    fireEvent.change(within(dialog).getByLabelText('Nom'), { target: { value: 'Voyage' } })
    fireEvent.change(within(dialog).getByLabelText('Montant cible ($US)'), { target: { value: '3000' } })
    calls.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => calls.some((c) => c.method === 'POST'))
    expect(calls[0].body).toMatchObject({ currency: 'USD', target_amount: 3000 })
  })
})

describe('Objectifs — création incomplète', () => {
  it('dit quel champ manque sans rien envoyer', async () => {
    await open()
    const dialog = await openForm()
    calls.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => within(dialog).queryByText('Il manque le nom et le montant cible.') !== null)
    fireEvent.change(within(dialog).getByLabelText('Nom'), { target: { value: 'Voyage' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => within(dialog).queryByText('Il manque le montant cible.') !== null)
    expect(calls).toEqual([])
  })
})

describe('Objectifs — revue du formulaire', () => {
  it('envoie les valeurs du contrat de l’API', async () => {
    await open()
    const dialog = await openForm()
    fireEvent.change(within(dialog).getByLabelText('Nom'), { target: { value: 'Voyage' } })
    fireEvent.change(within(dialog).getByLabelText(/Montant cible/), { target: { value: '3000' } })
    calls.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => calls.some((c) => c.method === 'POST'))
    expect(calls[0].body).toMatchObject({ goal_type: 'ASSET', priority: 'MEDIUM', strategy_type: 'MODERATE' })
  })

  it('efface le message dès qu’on corrige ou qu’on ferme, et signale un montant invalide', async () => {
    await open()
    let dialog = await openForm()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => text(dialog).includes('Il manque'))
    fireEvent.change(within(dialog).getByLabelText('Nom'), { target: { value: 'Voyage' } })
    expect(text(dialog)).not.toContain('Il manque')
    fireEvent.change(within(dialog).getByLabelText(/Montant cible/), { target: { value: '-5' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }))
    await until(() => text(dialog).includes('Le montant cible est invalide.'))
    expect(text(dialog)).not.toContain('Il manque')
    fireEvent.keyDown(dialog, { key: 'Escape' })
    await until(() => screen.queryByRole('dialog') === null)
    dialog = await openForm()
    expect(text(dialog)).not.toContain('invalide')
  })
})
