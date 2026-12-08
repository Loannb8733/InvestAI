import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import { failure, openCrowdfunding, pause, shown, until } from '@/test/crowdfundingHarness'
import { chooseOption, reduceMotion } from '@/test/render'
import CREATE_IN_FINE from '@/test/crowdfunding/createInFine.json'
import CREATE_AMORTIZABLE from '@/test/crowdfunding/projectsCreateAmortizable.json'
import PATCH_DELAYED from '@/test/crowdfunding/projectsPatchDelayed.json'
import REPAY_COUPON from '@/test/crowdfunding/repayCoupon.json'
import STRESS_NOMINAL from '@/test/crowdfunding/projectsStressNominal.json'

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
const BUREAUX = '00000000-0000-4000-8000-000000000012'
const ENTRY = '/crowdfunding?tab=projects'
const UPLOAD_FAILED = 'Projet créé, mais les documents n\'ont pas été envoyés. Réessaie depuis la fiche du projet.'
const ready = shown('Bureaux Part-Dieu')
const lastWrite = () => calls.filter((c) => c.method !== 'GET').at(-1)
const ancestor = (el: HTMLElement, test: (candidate: HTMLElement) => boolean) => {
  let candidate: HTMLElement | null = el
  while (candidate && !test(candidate)) candidate = candidate.parentElement
  return candidate as HTMLElement
}
const hasEdit = (el: HTMLElement) => within(el).queryAllByRole('button', { name: 'Modifier' }).length > 0
const card = (name: string) => within(ancestor(screen.getByRole('heading', { level: 3, name }), hasEdit))
const dialog = () => screen.getByRole('dialog')
const type = (placeholder: string, value: string) => fireEvent.change(within(dialog()).getByPlaceholderText(placeholder), { target: { value } })
const combos = () => within(dialog()).getAllByRole('combobox')
const button = (name: RegExp | string) => within(dialog()).getByRole('button', { name }) as HTMLButtonElement
const pdf = (name: string, size = 1024, kind = 'application/pdf') => new File(['x'.repeat(size)], name, { type: kind })
const addFiles = (files: File[]) => fireEvent.change(dialog().querySelector('input[type=file]') as HTMLInputElement, { target: { files } })
const fields = () => [...dialog().querySelectorAll<HTMLInputElement>('input:not([type=file]), textarea')]
const unnamed = () => [...fields(), ...combos()].filter((f) => !(f as HTMLInputElement).labels?.length && !f.getAttribute('aria-label')).length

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

async function submit(name: RegExp | string) {
  calls.length = 0
  toasts.length = 0
  fireEvent.click(button(name))
  await until(() => toasts.length > 0)
  await pause(200)
  return toasts.map((t) => t.title)
}

async function openRepayment() {
  await openCrowdfunding(ENTRY, ready)
  fireEvent.click(card('Bureaux Part-Dieu').getByRole('button', { name: /Versement/ }))
  await screen.findByRole('dialog')
}

async function openReceived() {
  await openCrowdfunding(ENTRY, ready)
  fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: /Sentinel/ }))
  await until(shown('TRI contractuel'))
  fireEvent.click(screen.getAllByRole('button', { name: 'Reçu' })[0])
  await screen.findByRole('dialog')
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset({
    ...crowdfundingRoutes(),
    'POST /crowdfunding': ok(CREATE_AMORTIZABLE),
    [`PATCH /crowdfunding/${TILLEULS}`]: ok(PATCH_DELAYED),
    [`POST /crowdfunding/${TILLEULS}/repayments`]: ok(REPAY_COUPON),
    [`GET /crowdfunding/${TILLEULS}/stress-test`]: ok(STRESS_NOMINAL),
    [`POST /crowdfunding/${CREATE_IN_FINE.id}/documents`]: failure,
    [`POST /crowdfunding/${CREATE_AMORTIZABLE.id}/documents`]: failure,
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

describe('Projets — une information par échec d’écriture', () => {
  it('n°3 création et modification refusées : un seul toast chacune', async () => {
    routes['POST /crowdfunding'] = failure
    routes[`PATCH /crowdfunding/${TILLEULS}`] = failure
    await openForm()
    fillMinimal()
    const created = await submit('Créer')
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await until(() => screen.queryByRole('dialog') === null)
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: 'Modifier' }))
    await screen.findByRole('dialog')
    type('9.5', '10.5')
    const updated = await submit('Modifier')
    expect({ created: created.length, updated: updated.length }).toEqual({ created: 1, updated: 1 })
  })

  it('n°3 versement et « Reçu » refusés : un seul toast chacun', async () => {
    routes[`POST /crowdfunding/${BUREAUX}/repayments`] = failure
    routes[`POST /crowdfunding/${TILLEULS}/repayments`] = failure
    await openRepayment()
    type('6.72', '12')
    const repayment = await submit('Enregistrer')
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await until(() => screen.queryByRole('dialog') === null)
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: /Sentinel/ }))
    await until(shown('TRI contractuel'))
    fireEvent.click(screen.getAllByRole('button', { name: 'Reçu' })[0])
    await screen.findByRole('dialog')
    const received = await submit('Confirmer')
    expect({ repayment: repayment.length, received: received.length }).toEqual({ repayment: 1, received: 1 })
  })

  it('n°4 téléversement en échec : un seul toast, dialogue fermé', async () => {
    await openForm()
    addFiles([pdf('deck.pdf', 2048)])
    fillMinimal()
    expect(await submit('Créer')).toEqual([UPLOAD_FAILED])
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Projets — données envoyées', () => {
  it('n°6 et n°8 envoie une flat tax à 0 et pas de fréquence masquée', async () => {
    await openForm()
    fillMinimal()
    chooseOption(combos()[1], 'Amortissable')
    await until(() => combos().length === 3)
    type('30', '0')
    await submit('Créer')
    const body = lastWrite()?.body as Record<string, unknown>
    expect(body.tax_rate).toBe(0)
    expect(body).not.toHaveProperty('interest_frequency')
    expect(body).not.toHaveProperty('delay_months')
  })

  it('n°7 n’envoie en PATCH que les champs modifiés', async () => {
    await openCrowdfunding(ENTRY, ready)
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: 'Modifier' }))
    await screen.findByRole('dialog')
    type('9.5', '10.5')
    await submit('Modifier')
    expect(lastWrite()?.body).toEqual({ annual_rate: 10.5 })
  })

  it('n°9 valide montant, taux, durée et retard avec un message par champ', async () => {
    await openForm()
    fillMinimal()
    const cases: Array<[string, string, string]> = [
      ['500', '-200', 'Le montant doit être supérieur à 0.'],
      ['9.5', '150', 'Le taux doit être compris entre 0 et 100 %.'],
      ['24', '0', 'La durée doit être comprise entre 1 et 360 mois.'],
    ]
    for (const [placeholder, value, message] of cases) {
      type(placeholder, value)
      expect(within(dialog()).getByText(message)).toBeTruthy()
      expect(button('Créer').disabled).toBe(true)
    }
    type('500', '1500')
    type('9.5', '9.5')
    type('24', '18')
    chooseOption(combos().at(-1) as HTMLElement, 'En retard')
    await until(() => within(dialog()).queryByPlaceholderText('0') !== null)
    type('0', '121')
    expect(within(dialog()).getByText('Le retard doit être compris entre 0 et 120 mois.')).toBeTruthy()
    expect(button('Créer').disabled).toBe(true)
  })

  it('n°10 refuse les montants de versement négatifs avec un message', async () => {
    await openRepayment()
    type('6.72', '-5')
    type('0.00', '10')
    expect(within(dialog()).getByText('Les montants ne peuvent pas être négatifs.')).toBeTruthy()
    expect(button('Enregistrer').disabled).toBe(true)
  })

  it('n°11 ventile « Reçu » selon le montant saisi', async () => {
    await openReceived()
    fireEvent.change(dialog().querySelector('input[type=number]') as HTMLInputElement, { target: { value: '20' } })
    await submit('Confirmer')
    expect(lastWrite()?.body).toMatchObject({ amount: 20, interest_amount: 20, payment_type: 'interest' })
  })

  it('n°12 prend la date locale du jour à l’ouverture', async () => {
    await openCrowdfunding(ENTRY, ready)
    vi.setSystemTime(new Date(2027, 0, 5, 0, 30))
    fireEvent.click(card('Bureaux Part-Dieu').getByRole('button', { name: /Versement/ }))
    await screen.findByRole('dialog')
    expect((dialog().querySelector('input[type=date]') as HTMLInputElement).value).toBe('2027-01-05')
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await until(() => screen.queryByRole('dialog') === null)
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: /Sentinel/ }))
    await until(shown('TRI contractuel'))
    vi.setSystemTime(new Date(2027, 0, 6, 0, 30))
    fireEvent.click(screen.getAllByRole('button', { name: 'Reçu' })[0])
    await screen.findByRole('dialog')
    expect((dialog().querySelector('input[type=date]') as HTMLInputElement).value).toBe('2027-01-06')
  })

  it('n°13 signale les PDF en trop, trop lourds ou d’un autre type', async () => {
    await openForm()
    const heavy = pdf('gros.pdf')
    Object.defineProperty(heavy, 'size', { value: 11 * 1024 * 1024 })
    addFiles([heavy, pdf('photo.png', 10, 'image/png'), ...[1, 2, 3, 4, 5, 6].map((n) => pdf(`annexe-${n}.pdf`))])
    const shownText = visibleText(dialog()).join(' ')
    expect(shownText).toContain('gros.pdf dépasse 10 Mo.')
    expect(shownText).toContain('photo.png n’est pas un PDF.')
    expect(shownText).toContain('5 documents au maximum : annexe-6.pdf n’a pas été ajouté.')
    expect(shownText).toContain('annexe-5.pdf 1 Ko')
  })
})

describe('Projets — libellés et accessibilité des formulaires', () => {
  it('n°14 nomme tous les champs du formulaire, du versement et de « Reçu »', async () => {
    await openForm()
    chooseOption(combos().at(-1) as HTMLElement, 'En retard')
    await until(() => within(dialog()).queryByPlaceholderText('0') !== null)
    const form = unnamed()
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await until(() => screen.queryByRole('dialog') === null)
    fireEvent.click(card('Bureaux Part-Dieu').getByRole('button', { name: /Versement/ }))
    await screen.findByRole('dialog')
    const repayment = [...dialog().querySelectorAll<HTMLInputElement>('input, textarea')].filter((f) => !f.labels?.length).length
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await until(() => screen.queryByRole('dialog') === null)
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: /Sentinel/ }))
    await until(shown('TRI contractuel'))
    fireEvent.click(screen.getAllByRole('button', { name: 'Reçu' })[0])
    await screen.findByRole('dialog')
    const received = [...dialog().querySelectorAll<HTMLInputElement>('input')].filter((f) => !f.labels?.length).length
    expect({ form, repayment, received }).toEqual({ form: 0, repayment: 0, received: 0 })
  })

  it('n°15 et n°23 nomme « Retirer » et tutoie la zone de dépôt', async () => {
    await openForm()
    addFiles([pdf('deck.pdf', 2048), pdf('dici.pdf', 300)])
    await until(() => within(dialog()).queryByText('dici.pdf') !== null)
    expect(button('Retirer deck.pdf')).toBeTruthy()
    const shownText = visibleText(dialog()).join(' ')
    expect(shownText).toContain('Clique pour ajouter des PDF (5 au maximum, 10 Mo chacun)')
    expect(shownText).toContain('deck.pdf 2 Ko')
    expect(shownText).toContain('dici.pdf < 1 Ko')
  })

  it('n°23 et n°24 libelle les montants dans la devise de l’utilisateur', async () => {
    resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: { ...SIGNED_IN_USER, preferredCurrency: 'USD' } })
    await openRepayment()
    const repayment = visibleText(dialog()).join(' ')
    expect(repayment).toContain('Intérêts ($US)')
    expect(repayment).toContain('Capital ($US)')
    expect(repayment).not.toMatch(/€|Parts/)
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await until(() => screen.queryByRole('dialog') === null)
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un projet' }))
    await screen.findByRole('dialog')
    expect(visibleText(dialog()).join(' ')).toContain('Montant investi ($US)')
  })
})
