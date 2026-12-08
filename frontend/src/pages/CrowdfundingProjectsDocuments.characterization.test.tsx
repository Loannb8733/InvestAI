import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import { between, disabledControls, failure, golden, invalidated, openCrowdfunding, pause, shown, until } from '@/test/crowdfundingHarness'
import { captureDownloads, recordingAdapter, type Download } from '@/test/reportsHarness'
import { reduceMotion } from '@/test/render'
import REPAY_COUPON from '@/test/crowdfunding/repayCoupon.json'
import STRESS_NOMINAL from '@/test/crowdfunding/projectsStressNominal.json'
import WITH_DOCUMENTS from '@/test/crowdfunding/projectsWithDocuments.json'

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
const DECK = WITH_DOCUMENTS.documents[0].id
const ENTRY = '/crowdfunding?tab=projects'
const writes = () => calls.filter((c) => c.method !== 'GET')
const reads = () => calls.filter((c) => c.method === 'GET').map((c) => c.url)
const downloads: Download[] = []
const ancestor = (el: HTMLElement, test: (candidate: HTMLElement) => boolean) => {
  let candidate: HTMLElement | null = el
  while (candidate && !test(candidate)) candidate = candidate.parentElement
  return candidate as HTMLElement
}
const hasButton = (name: string) => (el: HTMLElement) => within(el).queryAllByRole('button', { name }).length > 0
const panel = () => ancestor(screen.getByRole('heading', { name: /^Sentinel —/ }), hasButton('Nominal'))
const tilleuls = () => screen.getByRole('heading', { level: 3, name: 'Résidence des Tilleuls' })
const receivedButtons = () => within(panel()).queryAllByRole('button', { name: 'Reçu' })
const popover = () => screen.getByRole('dialog')

async function openTimeline() {
  await openCrowdfunding(ENTRY, shown('Bureaux Part-Dieu'))
  fireEvent.click(tilleuls())
  await until(shown('TRI contractuel'))
}

async function openPopover(index: number) {
  fireEvent.click(receivedButtons()[index])
  await screen.findByRole('dialog')
  const fields = [...popover().querySelectorAll('input')]
  return { text: visibleText(popover()), fields: fields.map((f) => `${f.type} = ${f.value}`), labelled: fields.filter((f) => f.labels && f.labels.length > 0).length }
}

async function confirm() {
  calls.length = 0
  toasts.length = 0
  invalidated.length = 0
  fireEvent.click(within(popover()).getByRole('button', { name: 'Confirmer' }))
  await until(() => toasts.some((t) => t.title !== 'Erreur serveur'))
  await pause(100)
  return { writes: writes(), reads: reads(), toasts: [...toasts], received: receivedButtons().length, invalidated: [...invalidated] }
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset({
    ...crowdfundingRoutes(),
    [`POST /crowdfunding/${TILLEULS}/repayments`]: ok(REPAY_COUPON),
    [`GET /crowdfunding/${TILLEULS}/stress-test`]: ok(STRESS_NOMINAL),
    [`GET /crowdfunding/documents/${DECK}/download`]: ok(new Blob(['%PDF-1.4'], { type: 'application/pdf' })),
  })
  toasts.length = 0
  downloads.length = 0
  reduceMotion()
  captureDownloads(downloads)
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  http.defaults.adapter = server.adapter
})

describe('Projets — échéancier Sentinel', () => {
  it('marque une échéance en retard comme reçue avec un montant corrigé', async () => {
    await openTimeline()
    const before = { received: receivedButtons().length, disabled: disabledControls(panel()) }
    const opened = await openPopover(0)
    fireEvent.change(popover().querySelector('input[type=number]') as HTMLInputElement, { target: { value: '20' } })
    const edited = visibleText(popover())
    const result = await confirm()
    await golden('projets_echeance_recue', { before, opened, edited, ...result })
  })

  it('déduit intérêts et capital de la dernière échéance', async () => {
    await openTimeline()
    const opened = await openPopover(receivedButtons().length - 1)
    const result = await confirm()
    await golden('projets_echeance_finale', { opened, ...result })
  })

  it('bloque Confirmer sans date ni montant positif', async () => {
    await openTimeline()
    await openPopover(0)
    const amount = popover().querySelector('input[type=number]') as HTMLInputElement
    const date = popover().querySelector('input[type=date]') as HTMLInputElement
    const button = () => (within(popover()).getByRole('button', { name: 'Confirmer' }) as HTMLButtonElement).disabled
    const steps: Record<string, boolean> = { initial: button() }
    fireEvent.change(amount, { target: { value: '0' } })
    steps.montant_nul = button()
    fireEvent.change(amount, { target: { value: '21.8' } })
    fireEvent.change(date, { target: { value: '' } })
    steps.sans_date = button()
    await golden('projets_echeance_validation', { steps, text: visibleText(popover()), calls: writes() })
  })

  it('remet l’échéance à recevoir quand l’enregistrement échoue', async () => {
    routes[`POST /crowdfunding/${TILLEULS}/repayments`] = failure
    await openTimeline()
    await openPopover(0)
    const result = await confirm()
    await golden('projets_echeance_refusee', { ...result, popover: screen.queryByRole('dialog') !== null })
  })
})

describe('Projets — documents', () => {
  it('liste les documents et télécharge un PDF', async () => {
    routes['GET /crowdfunding'] = ok([WITH_DOCUMENTS])
    http.defaults.adapter = recordingAdapter(server)
    const container = await openCrowdfunding(ENTRY, shown('deck.pdf'))
    const cardRoot = ancestor(tilleuls(), hasButton('Modifier'))
    const buttons = within(cardRoot).getAllByRole('button', { name: '' }).slice(0, 2)
    const names = buttons.map((b) => b.getAttribute('aria-label') ?? b.textContent)
    calls.length = 0
    fireEvent.click(buttons[0])
    await until(() => downloads.length > 0)
    const downloaded = { calls: [...calls], downloads: [...downloads], toasts: [...toasts] }
    calls.length = 0
    fireEvent.click(buttons[1])
    await until(() => toasts.some((t) => t.title === 'Erreur de téléchargement'))
    await pause(100)
    await golden('projets_documents', {
      text: between(visibleText(cardRoot), 'document(s)', 'Intérêts (bruts)'),
      names,
      card: visibleText(container).filter((line) => /document/.test(line)),
      download: downloaded,
      missing: { calls: [...calls], downloads: [...downloads], toasts: [...toasts] },
    })
  })
})
