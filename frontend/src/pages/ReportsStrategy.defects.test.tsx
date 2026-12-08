import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, holdRequests, openReports, pause, recordingAdapter, shown, until } from '@/test/reportsHarness'
import { NOW, reportsRoutes } from '@/test/reportsFixtures'
import { reduceMotion } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/bar', () => import('@/test/reportsCharts'))
vi.mock('@nivo/line', () => import('@/test/reportsCharts'))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const adapter = recordingAdapter(server)
const RETRY = 'Le serveur n’a pas répondu. Réessaie dans un instant.'
const SAVED = { targets: { L1: 0.6, L2: 0.1, Stable: 0.3 } }
const CLASSES = [/Blockchains principales/, /Réseaux secondaires/, /DeFi/, /Stablecoins/, /Cryptos mèmes/, /Autres/]
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const panel = () => screen.getByRole('tabpanel')
const text = () => visibleText(panel()).join(' ')
const inputs = () => screen.getAllByRole('spinbutton') as HTMLInputElement[]
const button = (name: RegExp) => screen.getByRole('button', { name })
const ORDERS = 'Ordres de rééquilibrage suggérés'

async function open() {
  await openReports('/reports?tab=strategy', () => urls().includes('GET /reports/rebalancing/targets') && shown('Allocation cible')())
  await pause(200)
}

async function press(name: RegExp, done: () => boolean) {
  toasts.length = 0
  fireEvent.click(button(name))
  await until(done)
  await pause(100)
}

const compute = () => press(/Calculer/, shown(ORDERS))

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = adapter
  server.reset(reportsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Stratégie — une information par échec', () => {
  it('un calcul en échec donne un seul message clair', async () => {
    routes['POST /reports/rebalancing'] = failure
    await open()
    await press(/Calculer/, () => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Rééquilibrage non calculé', description: RETRY }])
  })

  it('un PDF en échec donne un seul message clair', async () => {
    routes['POST /reports/rebalancing/pdf'] = failure
    await open()
    await compute()
    await press(/Exporter en PDF/, () => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([{ variant: 'destructive', title: 'PDF non exporté', description: RETRY }])
  })

  it('une cible non enregistrée donne un seul message clair', async () => {
    routes['PUT /reports/rebalancing/targets'] = failure
    await open()
    await press(/Définir comme cible/, () => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Cible non enregistrée', description: RETRY }])
  })
})

describe('Stratégie — cible', () => {
  it('dit que la cible enregistrée est indisponible au lieu de la remplacer en silence', async () => {
    routes['GET /reports/rebalancing/targets'] = failure
    await open()
    expect(toasts).toEqual([])
    expect(text()).toMatch(/Ta cible enregistrée n’a pas pu être chargée : valeurs par défaut affichées/)
  })

  it('garde la saisie faite avant l’arrivée de la cible enregistrée et le dit', async () => {
    routes['GET /reports/rebalancing/targets'] = ok(SAVED)
    const release = holdRequests(adapter)
    await openReports('/reports?tab=strategy', shown('Allocation cible'))
    fireEvent.change(inputs()[0], { target: { value: '55' } })
    release()
    await until(() => urls().includes('GET /reports/rebalancing/targets'))
    await pause(200)
    expect(inputs().map((input) => input.value)).toEqual(['55', '10', '15', '15', '5', '5'])
    expect(text()).toMatch(/Ta cible enregistrée est arrivée après ta saisie : ta saisie est conservée/)
    fireEvent.click(button(/Reprendre la cible enregistrée/))
    await pause(50)
    expect(inputs().map((input) => input.value)).toEqual(['60', '10', '0', '30', '0', '0'])
    expect(text()).not.toMatch(/arrivée après ta saisie/)
  })

  it('nomme chaque champ et chaque curseur', async () => {
    await open()
    for (const name of CLASSES) {
      expect(screen.getByRole('spinbutton', { name })).toBeTruthy()
      expect(screen.getByRole('slider', { name })).toBeTruthy()
    }
  })
})

describe('Stratégie — résultat', () => {
  it('retire le résultat calculé pour une autre cible', async () => {
    await open()
    await compute()
    fireEvent.change(inputs()[0], { target: { value: '45' } })
    fireEvent.change(inputs()[5], { target: { value: '10' } })
    await pause(50)
    expect(shown(ORDERS)()).toBe(false)
    expect(text()).toMatch(/La cible a changé : relance le calcul/)
  })

  it('demande d’ajuster le total avant de relancer quand il n’est pas à 100 %', async () => {
    await open()
    await compute()
    fireEvent.change(inputs()[0], { target: { value: '30' } })
    await pause(50)
    expect(text()).toMatch(/La cible a changé : ajuste le total à 100\s% puis relance le calcul/)
    expect(text()).not.toMatch(/: relance le calcul/)
  })

  it('ne laisse pas exporter un PDF quand le total n’est pas à 100 %', async () => {
    await open()
    await compute()
    fireEvent.change(inputs()[0], { target: { value: '60' } })
    await pause(50)
    const exportButton = screen.queryByRole('button', { name: /Exporter en PDF/ }) as HTMLButtonElement | null
    expect(exportButton === null || exportButton.disabled).toBe(true)
    expect(text()).toMatch(/Le total doit faire 100\s%/)
  })

  it('affiche les nombres au format français', async () => {
    await open()
    await compute()
    expect(text()).toMatch(/[-−]5,0\s%/)
    expect(text()).toMatch(/10,0\s%/)
    expect(text()).toMatch(/4\s602/)
    expect(text()).not.toMatch(/\d\.\d|4602|\d%/)
  })

  it('montre les montants dans la devise de l’utilisateur', async () => {
    resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: { ...SIGNED_IN_USER, preferredCurrency: 'USD' } })
    await open()
    await compute()
    expect(text()).toMatch(/6\s000,00\s\$US/)
    expect(text()).not.toMatch(/€|EUR/)
  })

  it('donne le taux d’imposition de la réponse', async () => {
    await open()
    await compute()
    expect(text()).toMatch(/Impôt estimé \(31,4\s%\)/)
    expect(text()).not.toMatch(/30\s?%/)
  })

  it('parle français, sans jargon, et tutoie', async () => {
    await open()
    await compute()
    const shownText = text()
    await press(/Définir comme cible/, () => toasts.length > 0)
    const titles = [...panel().querySelectorAll('[title]')].map((el) => el.getAttribute('title'))
    const all = [shownText, ...titles, JSON.stringify(toasts)].join(' ')
    expect(shownText).toMatch(/Allocation actuelle et cible/)
    expect(shownText).toMatch(/Concentration/)
    expect(all).not.toMatch(/HHI|\bvs\b|dashboard|Layer|\bMeme\b|PV latente|\b(vous|votre|vos)\b/i)
  })
})
