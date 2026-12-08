import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import { between, disabledControls, failure, golden, invalidated, openCrowdfunding, pause, shown, until } from '@/test/crowdfundingHarness'
import { reduceMotion } from '@/test/render'
import REPAY_SPLIT from '@/test/crowdfunding/projectsRepaySplit.json'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const BUREAUX = '00000000-0000-4000-8000-000000000012'
const REFERRAL = '00000000-0000-4000-8000-000000000042'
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
const dialog = () => screen.getByRole('dialog')
const type = (placeholder: string, value: string) => fireEvent.change(within(dialog()).getByPlaceholderText(placeholder), { target: { value } })
const dateField = () => dialog().querySelector('input[type=date]') as HTMLInputElement
const save = () => within(dialog()).getByRole('button', { name: 'Enregistrer' }) as HTMLButtonElement
const fields = () => [...dialog().querySelectorAll<HTMLInputElement>('input, textarea')].map((f) => `${f.placeholder || f.type} = ${f.value}`)

async function openRepayment(project: string) {
  await openCrowdfunding(ENTRY, ready)
  fireEvent.click(card(project).getByRole('button', { name: /Versement/ }))
  await screen.findByRole('dialog')
}

async function send() {
  calls.length = 0
  toasts.length = 0
  fireEvent.click(save())
  await until(() => toasts.some((t) => t.title !== 'Erreur serveur'))
  await pause(100)
  return { writes: writes(), reads: reads(), toasts: [...toasts], open: screen.queryByRole('dialog') !== null, invalidated: [...invalidated] }
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset({
    ...crowdfundingRoutes(),
    [`POST /crowdfunding/${BUREAUX}/repayments`]: ok(REPAY_SPLIT),
    [`DELETE /crowdfunding/${BUREAUX}/repayments/${REFERRAL}`]: ok(null),
  })
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Projets — versements', () => {
  it('enregistre un versement ventilé intérêts, capital et taxes', async () => {
    await openRepayment('Bureaux Part-Dieu')
    const initial = { text: visibleText(dialog()), fields: fields(), disabled: disabledControls(dialog()) }
    type('6.72', '13.33')
    type('0.00', '166.67')
    type('2.03', '4')
    type('Coupon mensuel mars 2026…', 'Échéance février')
    fireEvent.change(dateField(), { target: { value: '2026-02-16' } })
    const filled = visibleText(dialog())
    const result = await send()
    await golden('projets_versement_ventile', { initial, filled, ...result })
  })

  it('déduit le type de versement et omet les montants nuls', async () => {
    const cases: Record<string, unknown> = {}
    const entries: Array<[string, string, string]> = [['intérêts seuls', '12', ''], ['capital seul', '', '250'], ['intérêts négatifs', '-5', '10']]
    for (const [label, interest, capital] of entries) {
      cleanup()
      await openCrowdfunding(ENTRY, ready)
      fireEvent.click(card('Bureaux Part-Dieu').getByRole('button', { name: /Versement/ }))
      await screen.findByRole('dialog')
      type('6.72', interest)
      type('0.00', capital)
      const summary = between(visibleText(dialog()), 'Montant enregistré (brut)', 'Notes (optionnel)')
      cases[label] = { summary, ...(interest.startsWith('-') ? { disabled: save().disabled } : await send()) }
    }
    await golden('projets_versement_types', cases)
  })

  it('n’active Enregistrer qu’avec une date et un montant brut positif', async () => {
    await openRepayment('Bureaux Part-Dieu')
    const steps: Record<string, boolean> = { vide: save().disabled }
    type('2.03', '5')
    steps.taxes_seules = save().disabled
    type('6.72', '10')
    type('0.00', '-10')
    steps.somme_nulle = save().disabled
    type('0.00', '1')
    steps.positif = save().disabled
    fireEvent.change(dateField(), { target: { value: '' } })
    steps.sans_date = save().disabled
    await golden('projets_versement_validation', { steps, text: visibleText(dialog()) })
  })

  it('garde le dialogue ouvert quand l’enregistrement est refusé', async () => {
    routes[`POST /crowdfunding/${BUREAUX}/repayments`] = failure
    await openRepayment('Bureaux Part-Dieu')
    type('6.72', '12')
    const result = await send()
    await golden('projets_versement_refuse', { ...result, fields: fields() })
  })

  it('supprime un versement après confirmation', async () => {
    await openCrowdfunding(ENTRY, ready)
    const removers = card('Bureaux Part-Dieu').getAllByRole('button', { name: 'Supprimer ce versement' })
    fireEvent.click(removers[0])
    const confirm = await screen.findByRole('alertdialog')
    const text = visibleText(confirm)
    calls.length = 0
    fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0)
    await pause(100)
    await golden('projets_versement_supprime', { removers: removers.length, text, writes: writes(), reads: reads(), toasts: [...toasts], invalidated: [...invalidated] })
  })

  it('relaie une suppression de versement refusée', async () => {
    routes[`DELETE /crowdfunding/${BUREAUX}/repayments/${REFERRAL}`] = failure
    await openCrowdfunding(ENTRY, ready)
    fireEvent.click(card('Bureaux Part-Dieu').getAllByRole('button', { name: 'Supprimer ce versement' })[0])
    calls.length = 0
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0)
    await pause(100)
    await golden('projets_versement_suppression_refusee', { writes: writes(), toasts: [...toasts], open: screen.queryByRole('alertdialog') !== null, invalidated: [...invalidated] })
  })
})
