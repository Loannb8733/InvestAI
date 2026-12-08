import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { NOW, PROJECTS, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import { disabledControls, failure, golden, openCrowdfunding, pause, shown, snapshot, until } from '@/test/crowdfundingHarness'
import { holdRequests } from '@/test/reportsHarness'
import { chooseOption, reduceMotion } from '@/test/render'
import STRESS_12 from '@/test/crowdfunding/stress12.json'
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
const STRESS_URL = `GET /crowdfunding/${TILLEULS}/stress-test`
const ENTRY = '/crowdfunding?tab=projects'
const ready = shown('Bureaux Part-Dieu')
const ancestor = (el: HTMLElement, test: (candidate: HTMLElement) => boolean) => {
  let candidate: HTMLElement | null = el
  while (candidate && !test(candidate)) candidate = candidate.parentElement
  return candidate as HTMLElement
}
const hasButton = (name: string) => (el: HTMLElement) => within(el).queryAllByRole('button', { name }).length > 0
const hasTitle = (el: HTMLElement) => within(el).queryAllByRole('heading', { level: 3 }).length > 0
const titles = () => screen.queryAllByRole('button', { name: 'Modifier' }).map((b) => within(ancestor(b, hasTitle)).getAllByRole('heading', { level: 3 })[0].textContent)
const card = (name: string) => within(ancestor(screen.getByRole('heading', { level: 3, name }), hasButton('Modifier')))
const comboboxes = () => screen.getAllByRole('combobox')
const panel = () => ancestor(screen.getByRole('heading', { name: /^Sentinel —/ }), hasButton('Nominal'))
const stressSection = () => ancestor(within(panel()).getByText(/^TRI /), hasButton('Nominal'))
const sentinel = () => screen.queryByRole('heading', { name: /^Sentinel —/ }) !== null
const stressByDelay = (config: InternalAxiosRequestConfig) =>
  config.params?.delay_months === 12 ? { status: 200, data: STRESS_12 } : config.params?.delay_months === 6 ? failure() : { status: 200, data: STRESS_NOMINAL }

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset({ ...crowdfundingRoutes(), [STRESS_URL]: stressByDelay })
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  http.defaults.adapter = server.adapter
})

describe('Projets — liste', () => {
  it('affiche les six projets avec leurs résumés', async () => {
    const container = await openCrowdfunding(ENTRY, ready)
    await golden('projets_liste', {
      titles: titles(),
      comboboxes: comboboxes().map((c) => c.textContent),
      ...snapshot(calls, toasts, container),
    })
  })

  it('affiche un indicateur pendant le chargement', async () => {
    const release = holdRequests(server.adapter)
    const container = await openCrowdfunding(ENTRY, shown('Mes projets'))
    const loading = { text: visibleText(container), disabled: disabledControls(container), cards: titles().length }
    release()
    await until(ready)
    await golden('projets_chargement', { loading, after: titles() })
  })

  it('affiche l’état vide', async () => {
    routes['GET /crowdfunding'] = ok([])
    const container = await openCrowdfunding(ENTRY, shown('Aucun projet trouvé'))
    await golden('projets_vide', snapshot(calls, toasts, container))
  })

  it('affiche l’erreur puis recharge avec Réessayer', async () => {
    routes['GET /crowdfunding'] = failure
    const container = await openCrowdfunding(ENTRY, shown('Impossible de charger les projets'))
    const before = snapshot(calls, toasts, container)
    routes['GET /crowdfunding'] = ok(PROJECTS)
    calls.length = 0
    toasts.length = 0
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await until(ready)
    await golden('projets_erreur', { before, after: { calls: [...calls], toasts: [...toasts], titles: titles() } })
  })
})

describe('Projets — filtres et tri', () => {
  it('filtre par statut', async () => {
    await openCrowdfunding(ENTRY, ready)
    fireEvent.keyDown(comboboxes()[0], { key: 'Enter' })
    const options = screen.getAllByRole('option').map((o) => o.textContent)
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' })
    await until(() => screen.queryAllByRole('option').length === 0)
    const result: Record<string, unknown> = {}
    for (const option of options) {
      chooseOption(comboboxes()[0], option as string)
      await until(() => comboboxes()[0].textContent === option)
      result[option as string] = { trigger: comboboxes()[0].textContent, titles: titles(), empty: screen.queryByText('Aucun projet trouvé') !== null }
    }
    await golden('projets_filtre_statut', { options, result, calls: [...calls] })
  })

  it('trie par date, montant et taux', async () => {
    await openCrowdfunding(ENTRY, ready)
    fireEvent.keyDown(comboboxes()[1], { key: 'Enter' })
    const options = screen.getAllByRole('option').map((o) => o.textContent)
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' })
    await until(() => screen.queryAllByRole('option').length === 0)
    const result: Record<string, unknown> = {}
    for (const option of options) {
      chooseOption(comboboxes()[1], option as string)
      await until(() => comboboxes()[1].textContent === option)
      result[option as string] = titles()
    }
    await golden('projets_tri', { options, result })
  })
})

describe('Projets — panneau Sentinel', () => {
  it('ouvre l’échéancier et le stress test d’un projet', async () => {
    await openCrowdfunding(ENTRY, ready)
    calls.length = 0
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: /Sentinel/ }))
    await until(shown('9,01 %'))
    const opened = { calls: [...calls], text: visibleText(panel()), disabled: disabledControls(panel()) }
    fireEvent.click(screen.getByRole('button', { name: /échéance payée/ }))
    await until(() => within(panel()).queryByText('2 janv. 2026') !== null)
    const paid = visibleText(panel())
    await golden('projets_sentinel', { opened, paid })
  })

  it('dégrade le TRI selon le retard simulé et signale un calcul impossible', async () => {
    await openCrowdfunding(ENTRY, ready)
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: /Sentinel/ }))
    await until(shown('TRI contractuel'))
    const result: Record<string, unknown> = {}
    const expected: Array<[string, string]> = [['+12 mois', '5,99 %'], ['+6 mois', 'Calcul impossible'], ['+24 mois', '+0,0 pt'], ['Nominal', 'TRI contractuel']]
    for (const [label, final] of expected) {
      calls.length = 0
      fireEvent.click(within(panel()).getByRole('button', { name: label }))
      await until(() => within(stressSection()).queryAllByText(final).length > 0)
      result[label] = { calls: [...calls], text: visibleText(stressSection()) }
    }
    await golden('projets_stress_test', { result, toasts: [...toasts] })
  })

  it('referme le panneau par la croix ou en recliquant la carte', async () => {
    await openCrowdfunding(ENTRY, ready)
    const bureaux = () => screen.getByRole('button', { name: 'Bureaux Part-Dieu' })
    fireEvent.click(bureaux())
    await until(sentinel)
    const heading = screen.getByRole('heading', { name: /^Sentinel —/ }).textContent
    const close = within(panel()).getByRole('button', { name: 'Fermer le panneau Sentinel' })
    const closeName = close.getAttribute('aria-label') ?? close.textContent
    fireEvent.click(close)
    await until(() => !sentinel())
    const afterClose = sentinel()
    fireEvent.click(bureaux())
    await until(sentinel)
    fireEvent.click(bureaux())
    await pause(50)
    const afterReclick = sentinel()
    fireEvent.click(screen.getByRole('button', { name: 'Parking' }))
    await pause(50)
    await golden('projets_sentinel_fermeture', { heading, closeName, afterClose, afterReclick, withoutSchedule: sentinel() })
  })
})
