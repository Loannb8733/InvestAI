import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import { failure, openCrowdfunding, pause, shown, until } from '@/test/crowdfundingHarness'
import { holdRequests } from '@/test/reportsHarness'
import { chooseOption, reduceMotion } from '@/test/render'
import STRESS_12 from '@/test/crowdfunding/stress12.json'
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
const { routes } = server
const TILLEULS = '00000000-0000-4000-8000-000000000001'
const BUREAUX = '00000000-0000-4000-8000-000000000012'
const REFERRAL = '00000000-0000-4000-8000-000000000042'
const ENTRY = '/crowdfunding?tab=projects'
const ready = shown('Bureaux Part-Dieu')
const text = (root: HTMLElement = document.body) => visibleText(root).join(' ')
const ancestor = (el: HTMLElement, test: (candidate: HTMLElement) => boolean) => {
  let candidate: HTMLElement | null = el
  while (candidate && !test(candidate)) candidate = candidate.parentElement
  return candidate as HTMLElement
}
const hasButton = (name: string) => (el: HTMLElement) => within(el).queryAllByRole('button', { name }).length > 0
const cardRoot = (name: string) => ancestor(screen.getByRole('heading', { level: 3, name }), hasButton('Modifier'))
const card = (name: string) => within(cardRoot(name))
const panel = () => ancestor(screen.getByRole('heading', { name: /^Sentinel —/ }), hasButton('Nominal'))
const titles = () => screen.queryAllByRole('button', { name: 'Modifier' }).map((b) => within(ancestor(b, (el) => within(el).queryAllByRole('heading', { level: 3 }).length > 0)).getAllByRole('heading', { level: 3 })[0].textContent)
const alerts = () => screen.queryAllByRole('alert').map((el) => el.textContent ?? '')
const stressByDelay = (config: InternalAxiosRequestConfig) =>
  config.params?.delay_months === 12 ? { status: 200, data: STRESS_12 } : config.params?.delay_months === 6 ? failure() : { status: 200, data: STRESS_NOMINAL }

async function openSentinel(name = 'Résidence des Tilleuls') {
  await openCrowdfunding(ENTRY, ready)
  fireEvent.click(card(name).getByRole('button', { name: /Sentinel/ }))
  await until(shown('TRI contractuel'))
}

async function confirmDelete(trigger: HTMLElement) {
  fireEvent.click(trigger)
  toasts.length = 0
  fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
  await until(() => toasts.length > 0)
  await pause(200)
  return { toasts: toasts.length, open: screen.queryByRole('alertdialog') !== null }
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset({
    ...crowdfundingRoutes(),
    [`GET /crowdfunding/${TILLEULS}/stress-test`]: stressByDelay,
    [`DELETE /crowdfunding/${TILLEULS}`]: failure,
    [`DELETE /crowdfunding/${BUREAUX}/repayments/${REFERRAL}`]: failure,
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

describe('Projets — une information par échec', () => {
  it('n°1 liste en erreur : seul l’état inline en alerte, sans toast', async () => {
    routes['GET /crowdfunding'] = failure
    await openCrowdfunding(ENTRY, shown('Impossible de charger les projets'))
    await pause(200)
    expect(toasts).toEqual([])
    expect(alerts().some((a) => a.includes('Impossible de charger les projets'))).toBe(true)
  })

  it('n°2 stress test en échec : seul « Calcul impossible », en alerte', async () => {
    await openSentinel()
    fireEvent.click(within(panel()).getByRole('button', { name: '+6 mois' }))
    await until(shown('Calcul impossible'))
    await pause(200)
    expect(toasts).toEqual([])
    expect(alerts()).toContain('Calcul impossible')
  })

  it('n°3 et n°5 suppressions refusées : la confirmation reste ouverte, un seul toast', async () => {
    await openCrowdfunding(ENTRY, ready)
    const project = await confirmDelete(card('Résidence des Tilleuls').getAllByRole('button').at(-1) as HTMLElement)
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Annuler' }))
    await until(() => screen.queryByRole('alertdialog') === null)
    const repayment = await confirmDelete(card('Bureaux Part-Dieu').getAllByRole('button', { name: 'Supprimer ce versement' })[0])
    expect({ project, repayment }).toEqual({ project: { toasts: 1, open: true }, repayment: { toasts: 1, open: true } })
  })
})

describe('Projets — accessibilité', () => {
  it('n°14 nomme le filtre de statut et le tri', async () => {
    await openCrowdfunding(ENTRY, ready)
    expect(screen.getByRole('combobox', { name: 'Filtrer par statut' })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: 'Trier les projets' })).toBeTruthy()
  })

  it('n°15 nomme les boutons-icônes avec leur objet', async () => {
    routes['GET /crowdfunding'] = ok([WITH_DOCUMENTS])
    await openCrowdfunding(ENTRY, shown('deck.pdf'))
    fireEvent.click(card('Résidence des Tilleuls').getByRole('button', { name: /Sentinel/ }))
    await until(shown('TRI contractuel'))
    expect(card('Résidence des Tilleuls').getAllByRole('button', { name: 'Supprimer Résidence des Tilleuls' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Télécharger deck.pdf' })).toHaveLength(1)
    expect(within(panel()).getByRole('button', { name: 'Fermer le panneau Sentinel' })).toBeTruthy()
  })

  it('n°16 ouvre le panneau par un vrai bouton qui annonce son état', async () => {
    await openCrowdfunding(ENTRY, ready)
    const toggle = card('Bureaux Part-Dieu').getByRole('button', { name: 'Bureaux Part-Dieu' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggle)
    await until(shown('TRI contractuel'))
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
  })

  it('n°17 montre « Supprimer ce versement » et « Reçu » au clavier et au toucher', async () => {
    await openSentinel()
    const buttons = [card('Bureaux Part-Dieu').getAllByRole('button', { name: 'Supprimer ce versement' })[0], within(panel()).getAllByRole('button', { name: 'Reçu' })[0]]
    for (const button of buttons) {
      expect(button.className).toContain('focus-visible:opacity-100')
      expect(button.className).toContain('[@media(hover:none)]:opacity-100')
    }
  })

  it('n°18 dit le statut des échéances en texte et nomme le curseur', async () => {
    await openSentinel()
    expect(within(panel()).getByRole('slider', { name: 'Retard simulé' })).toBeTruthy()
    const rows = text(panel())
    expect(rows).toMatch(/Échéance en retard/)
    expect(rows).toMatch(/Échéance en attente/)
  })

  it('n°19 annonce le chargement de la liste', async () => {
    const release = holdRequests(server.adapter)
    await openCrowdfunding(ENTRY, shown('Ajouter un projet'))
    expect(screen.getByText('Chargement des projets…')).toBeTruthy()
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull()
    release()
    await until(ready)
  })
})

describe('Projets — formats et libellés', () => {
  it('n°20 écrit les taux, écarts et progressions en fr-FR', async () => {
    await openSentinel()
    const tilleuls = text(cardRoot('Résidence des Tilleuls'))
    expect(tilleuls).toContain('10 % par an')
    expect(tilleuls).toContain('52,2 %')
    expect(text(panel())).toContain('9,01 %')
    fireEvent.click(within(panel()).getByRole('button', { name: '+12 mois' }))
    await until(() => text(panel()).includes('5,99 %'))
    expect(text(panel())).toContain('−3,0 pts')
  })

  it('n°21 libelle le parrainage et tout type inconnu', async () => {
    await openCrowdfunding(ENTRY, ready)
    expect(text(cardRoot('Bureaux Part-Dieu'))).toContain('20/03/2026 — Parrainage')
  })

  it('n°22 affiche le nom de fichier décodé', async () => {
    routes['GET /crowdfunding'] = ok([WITH_DOCUMENTS])
    await openCrowdfunding(ENTRY, shown('deck.pdf'))
    expect(text()).toContain('fici "v2".pdf')
    expect(text()).toContain('2 documents')
  })

  it('n°23 tutoie, accorde et évite les majuscules de titre', async () => {
    await openCrowdfunding(ENTRY, ready)
    const page = text()
    expect(screen.getByRole('heading', { level: 2, name: 'Mes projets' })).toBeTruthy()
    expect(page).toContain('Gère tes investissements en crowdfunding')
    expect(page).not.toMatch(/\(s\)|In Fine|\.\.\./)
  })

  it('n°24 suit la devise de l’utilisateur et date les échéances payées', async () => {
    resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: { ...SIGNED_IN_USER, preferredCurrency: 'USD' } })
    await openSentinel()
    expect(text(cardRoot('Bureaux Part-Dieu'))).toContain('2 000,00 $US')
    expect(text(cardRoot('Bureaux Part-Dieu'))).not.toContain('€')
    fireEvent.click(within(panel()).getByRole('button', { name: /échéance payée/ }))
    await until(() => text(panel()).includes('2 janv. 2026'))
  })

  it('n°25 range les projets sans date en dernier dans les deux sens', async () => {
    await openCrowdfunding(ENTRY, ready)
    const sorts: Record<string, unknown> = {}
    for (const option of ['Date (ancien)', 'Date (récent)']) {
      chooseOption(screen.getAllByRole('combobox')[1], option)
      await until(() => screen.getAllByRole('combobox')[1].textContent === option)
      sorts[option] = titles().slice(-2).sort()
    }
    expect(sorts).toEqual({ 'Date (ancien)': ['Entrepôt', 'Parking'], 'Date (récent)': ['Entrepôt', 'Parking'] })
  })

  it('n°27 compte les versements non ventilés selon leur type et signale les mixtes', async () => {
    await openCrowdfunding(ENTRY, ready)
    expect(text(cardRoot('Résidence des Tilleuls'))).toContain('Intérêts (bruts) 25,00 € / 200,00 €')
    expect(text(cardRoot('Hôtel Lac'))).toContain('Intérêts (bruts) 180,00 € / 270,00 €')
    expect(text(cardRoot('Bureaux Part-Dieu'))).toContain('Intérêts (bruts) 13,33 € / 160,00 €')
    expect(text(cardRoot('Bureaux Part-Dieu'))).toContain('1 versement à ventiler (180,00 €)')
  })
})
