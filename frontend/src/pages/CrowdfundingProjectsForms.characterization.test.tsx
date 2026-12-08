import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import { between, disabledControls, failure, golden, invalidated, openCrowdfunding, pause, shown, until } from '@/test/crowdfundingHarness'
import { recordingAdapter } from '@/test/reportsHarness'
import { chooseOption, reduceMotion } from '@/test/render'
import CREATE_IN_FINE from '@/test/crowdfunding/createInFine.json'
import CREATE_AMORTIZABLE from '@/test/crowdfunding/projectsCreateAmortizable.json'
import PATCH_DELAYED from '@/test/crowdfunding/projectsPatchDelayed.json'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const TILLEULS = '00000000-0000-4000-8000-000000000001'
const ENTRY = '/crowdfunding?tab=projects'
const ready = shown('Bureaux Part-Dieu')
const writes = () => calls.filter((c) => c.method !== 'GET')
const reads = () => calls.filter((c) => c.method === 'GET').map((c) => c.url)
const ancestor = (el: HTMLElement, test: (candidate: HTMLElement) => boolean) => {
  let candidate: HTMLElement | null = el
  while (candidate && !test(candidate)) candidate = candidate.parentElement
  return candidate as HTMLElement
}
const hasEdit = (el: HTMLElement) => within(el).queryAllByRole('button', { name: 'Modifier' }).length > 0
const card = (name: string) => within(ancestor(screen.getByRole('heading', { level: 3, name }), hasEdit))
const trash = () => card('Résidence des Tilleuls').getByRole('button', { name: 'Supprimer Résidence des Tilleuls' }) as HTMLButtonElement
const dialog = () => screen.getByRole('dialog')
const byPlaceholder = (placeholder: string) => within(dialog()).getByPlaceholderText(placeholder)
const type = (placeholder: string, value: string) => fireEvent.change(byPlaceholder(placeholder), { target: { value } })
const dates = () => [...dialog().querySelectorAll<HTMLInputElement>('input[type=date]')]
const combos = () => within(dialog()).getAllByRole('combobox')
const submit = () => within(dialog()).getByRole('button', { name: /^(Créer|Modifier)$/ }) as HTMLButtonElement
const pdf = (name: string, size: number) => new File(['x'.repeat(size)], name, { type: 'application/pdf' })
const fileRows = () => between(visibleText(dialog()), 'Clique pour ajouter des PDF (5 au maximum, 10 Mo chacun)', 'Créer').slice(1)
const addFiles = (files: File[]) => fireEvent.change(dialog().querySelector('input[type=file]') as HTMLInputElement, { target: { files } })

function values() {
  const fields = [...dialog().querySelectorAll<HTMLInputElement>('input:not([type=file]), textarea')]
  return {
    fields: fields.map((f) => `${f.placeholder || f.type} = ${f.value}`),
    selects: combos().map((c) => c.textContent),
    labelled: fields.filter((f) => f.labels && f.labels.length > 0).length,
  }
}

async function openForm() {
  await openCrowdfunding(ENTRY, ready)
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter un projet' }))
  await screen.findByRole('dialog')
}

function fillMinimal() {
  chooseOption(combos()[0], 'Anaxago')
  type('Résidence Les Lilas - Paris 19', 'Résidence Étoile')
  type('500', '1500')
  type('9.5', '9.5')
  type('24', '18')
}

async function settled() {
  for (let count = -1; count !== toasts.length; ) {
    count = toasts.length
    await pause(300)
  }
}

async function send() {
  calls.length = 0
  toasts.length = 0
  fireEvent.click(submit())
  await until(() => toasts.some((t) => t.title !== 'Erreur serveur'))
  await settled()
  return { writes: writes(), reads: reads(), toasts: [...toasts], open: screen.queryByRole('dialog') !== null, invalidated: [...invalidated] }
}

function recordUploads(uploaded: string[][]) {
  const recording = recordingAdapter(server)
  http.defaults.adapter = (config) => {
    if (config.data instanceof FormData) {
      uploaded.push([`Content-Type: ${String(config.headers.get('Content-Type'))}`, ...config.data.getAll('files').map((f) => (f instanceof File ? `${f.name} (${f.size} o)` : String(f)))])
    }
    return recording(config)
  }
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset({
    ...crowdfundingRoutes(),
    'POST /crowdfunding': ok(CREATE_IN_FINE),
    [`PATCH /crowdfunding/${TILLEULS}`]: ok(PATCH_DELAYED),
    [`DELETE /crowdfunding/${TILLEULS}`]: ok(null),
  })
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  http.defaults.adapter = server.adapter
})

describe('Projets — création', () => {
  it('ouvre un formulaire vide et n’active Créer qu’une fois les champs requis remplis', async () => {
    await openForm()
    const initial = { text: visibleText(dialog()), ...values(), disabled: disabledControls(dialog()) }
    const steps: Record<string, boolean> = {}
    chooseOption(combos()[0], 'Wiseed')
    steps.plateforme = submit().disabled
    type('Résidence Les Lilas - Paris 19', 'Lofts')
    steps.nom = submit().disabled
    type('500', '-200')
    steps.montant_negatif = submit().disabled
    type('9.5', '150')
    steps.taux_150 = submit().disabled
    type('24', '0')
    steps.duree_zero = submit().disabled
    const platforms = (() => {
      fireEvent.keyDown(combos()[0], { key: 'Enter' })
      const names = screen.getAllByRole('option').map((o) => o.textContent)
      fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' })
      return names
    })()
    await golden('projets_formulaire_creation', { initial, steps, platforms })
  })

  it('crée un projet in fine avec dates, description et lien', async () => {
    await openForm()
    fillMinimal()
    chooseOption(combos()[2], 'Trimestriel')
    fireEvent.change(dates()[0], { target: { value: '2026-11-01' } })
    fireEvent.change(dates()[1], { target: { value: '2028-05-01' } })
    type("Division d'un ensemble immobilier en 5 lots…", 'Réhabilitation')
    type('https://…', 'https://exemple.fr/projet')
    const filled = values()
    const result = await send()
    await golden('projets_creation_in_fine', { filled, ...result })
  })

  it('crée un projet amortissable en retard avec une flat tax nulle', async () => {
    routes['POST /crowdfunding'] = ok(CREATE_AMORTIZABLE)
    await openForm()
    fillMinimal()
    chooseOption(combos()[1], 'Amortissable')
    await until(() => combos().length === 3)
    const amortizable = values().selects
    chooseOption(combos()[2], 'En retard')
    await until(() => within(dialog()).queryByText('Retard constaté (mois)') !== null)
    const delayed = { text: visibleText(dialog()), ...values() }
    type('30', '0')
    type('0', '4')
    const result = await send()
    await golden('projets_creation_amortissable', { amortizable, delayed, ...result })
  })

  it('garde le formulaire ouvert quand la création est refusée', async () => {
    routes['POST /crowdfunding'] = failure
    await openForm()
    fillMinimal()
    const result = await send()
    await golden('projets_creation_refusee', { ...result, after: values(), disabled: disabledControls(dialog()) })
  })

  it('joint des PDF à la création et les téléverse', async () => {
    routes[`POST /crowdfunding/${CREATE_IN_FINE.id}/documents`] = ok([])
    await openForm()
    const uploaded: string[][] = []
    recordUploads(uploaded)
    addFiles([pdf('deck.pdf', 2048), pdf('dici.pdf', 300)])
    await until(() => within(dialog()).queryByText('dici.pdf') !== null)
    const two = fileRows()
    const removeButton = within(dialog()).getAllByRole('button', { name: /^Retirer / })[0]
    const removeName = removeButton.getAttribute('aria-label') ?? removeButton.textContent
    fireEvent.click(removeButton)
    addFiles([1, 2, 3, 4, 5].map((n) => pdf(`annexe-${n}.pdf`, 1024)))
    await until(() => within(dialog()).queryByText('annexe-4.pdf') !== null)
    const capped = fileRows()
    fillMinimal()
    const result = await send()
    await golden('projets_creation_documents', { two, removeName, capped, ...result, uploaded })
  })

  it('annonce la création même quand le téléversement échoue', async () => {
    routes[`POST /crowdfunding/${CREATE_IN_FINE.id}/documents`] = failure
    await openForm()
    const uploaded: string[][] = []
    recordUploads(uploaded)
    addFiles([pdf('deck.pdf', 2048)])
    fillMinimal()
    calls.length = 0
    toasts.length = 0
    fireEvent.click(submit())
    await until(() => toasts.length > 0)
    await settled()
    await golden('projets_creation_upload_echoue', { writes: writes(), reads: reads(), toasts: [...toasts], open: screen.queryByRole('dialog') !== null, uploaded, invalidated: [...invalidated] })
  })
})

describe('Projets — modification et suppression', () => {
  it('pré-remplit le formulaire et n’envoie en PATCH que les champs modifiés', async () => {
    await openCrowdfunding(ENTRY, ready)
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: 'Modifier' }))
    await screen.findByRole('dialog')
    const prefilled = { title: within(dialog()).getByRole('heading').textContent, ...values() }
    type('9.5', '10.5')
    const result = await send()
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un projet' }))
    await screen.findByRole('dialog')
    const reopened = { title: within(dialog()).getByRole('heading').textContent, ...values() }
    await golden('projets_modification', { prefilled, ...result, reopened })
  })

  it('garde le formulaire ouvert quand la modification est refusée', async () => {
    routes[`PATCH /crowdfunding/${TILLEULS}`] = failure
    await openCrowdfunding(ENTRY, ready)
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: 'Modifier' }))
    await screen.findByRole('dialog')
    const unchanged = submit().disabled
    type('9.5', '11')
    const result = { unchanged, ...(await send()) }
    await golden('projets_modification_refusee', result)
  })

  it('demande confirmation avant de supprimer un projet', async () => {
    await openCrowdfunding(ENTRY, ready)
    const trashName = trash().getAttribute('aria-label') ?? trash().textContent
    fireEvent.click(trash())
    const confirm = await screen.findByRole('alertdialog')
    const text = visibleText(confirm)
    calls.length = 0
    fireEvent.click(within(confirm).getByRole('button', { name: 'Annuler' }))
    await until(() => screen.queryByRole('alertdialog') === null)
    const cancelled = { writes: writes(), open: screen.queryByRole('alertdialog') !== null }
    fireEvent.click(trash())
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0)
    await pause(100)
    await golden('projets_suppression', { trashName, text, cancelled, writes: writes(), reads: reads(), toasts: [...toasts], invalidated: [...invalidated] })
  })

  it('relaie une suppression refusée', async () => {
    routes[`DELETE /crowdfunding/${TILLEULS}`] = failure
    await openCrowdfunding(ENTRY, ready)
    fireEvent.click(trash())
    calls.length = 0
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0)
    await settled()
    await golden('projets_suppression_refusee', { writes: writes(), toasts: [...toasts], open: screen.queryByRole('alertdialog') !== null, invalidated: [...invalidated] })
  })
})
