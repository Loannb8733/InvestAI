import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import {
  captureDownloads,
  disabledControls,
  failure,
  golden,
  holdRequests,
  openReports,
  pause,
  shown,
  snapshot as capture,
  recordingAdapter,
  until,
  type Download,
} from '@/test/reportsHarness'
import { ALIGNED, NOW, reportsRoutes } from '@/test/reportsFixtures'
import { reduceMotion } from '@/test/render'

vi.hoisted(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-17T12:00:00Z') }))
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
const downloads: Download[] = []
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const panel = () => screen.getByRole('tabpanel')
const inputs = () => screen.getAllByRole('spinbutton') as HTMLInputElement[]
const sliders = () => screen.getAllByRole('slider')
const button = (name: RegExp) => screen.getByRole('button', { name })

function targets() {
  const lines = visibleText(panel())
  return {
    inputs: inputs().map((input) => input.value),
    sliders: sliders().map((slider) => slider.getAttribute('aria-valuenow')),
    total: lines.slice(lines.indexOf('Total :') + 1, lines.indexOf('Définir comme cible')),
    disabled: disabledControls(panel()),
  }
}

async function open(withDrift = false) {
  await openReports('/reports?tab=strategy', () => urls().includes('GET /reports/rebalancing/targets') && shown('Allocation cible')(), withDrift)
  await pause(200)
}

async function press(name: RegExp, done: () => boolean) {
  calls.length = 0
  toasts.length = 0
  downloads.length = 0
  fireEvent.click(button(name))
  await until(done)
  await pause(100)
  return { calls: [...calls], toasts: [...toasts], downloads: [...downloads] }
}

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = adapter
  server.reset(reportsRoutes())
  toasts.length = 0
  downloads.length = 0
  reduceMotion()
  captureDownloads(downloads)
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Stratégie — allocation cible', () => {
  it('part des cibles par défaut sans cible enregistrée', async () => {
    await open()
    const names = [...inputs(), ...sliders()].map((el) => el.getAttribute('aria-label') ?? el.getAttribute('aria-labelledby') ?? '(sans nom)')
    await golden('vue_strategie', { names, targets: targets(), ...capture(calls, toasts, panel()) })
  })

  it('reprend la cible enregistrée, en fractions', async () => {
    routes['GET /reports/rebalancing/targets'] = ok({ targets: { L1: 0.6, L2: 0.1, Stable: 0.3 } })
    await open()
    await until(() => inputs()[0].value === '60')
    await golden('cible_enregistree', targets())
  })

  it('cible indisponible : affiche les valeurs par défaut, seul le toast global prévient', async () => {
    routes['GET /reports/rebalancing/targets'] = failure
    await open()
    await golden('cible_indisponible', { targets: targets(), calls, toasts })
  })

  it('garde la saisie quand la cible enregistrée arrive après', async () => {
    routes['GET /reports/rebalancing/targets'] = ok({ targets: { L1: 0.6, L2: 0.1, Stable: 0.3 } })
    const release = holdRequests(adapter)
    await openReports('/reports?tab=strategy', shown('Allocation cible'))
    fireEvent.change(inputs()[0], { target: { value: '55' } })
    const typed = targets()
    release()
    await until(() => urls().includes('GET /reports/rebalancing/targets'))
    await pause(200)
    await golden('cible_apres_saisie', { typed, afterLoad: targets(), calls })
  })

  it('valide le total à 100 % au clavier et à la saisie', async () => {
    await open()
    const steps: Record<string, unknown> = {}
    fireEvent.change(inputs()[0], { target: { value: '40' } })
    steps['Layer 1 à 40'] = targets()
    for (let i = 0; i < 10; i += 1) fireEvent.keyDown(sliders()[1], { key: 'ArrowRight' })
    steps['Layer 2 +10 au curseur'] = targets()
    fireEvent.change(inputs()[2], { target: { value: '' } })
    steps['DeFi vidé'] = targets()
    fireEvent.change(inputs()[2], { target: { value: '150' } })
    steps['DeFi à 150'] = targets()
    fireEvent.change(inputs()[2], { target: { value: '15.7' } })
    steps['DeFi à 15.7'] = targets()
    calls.length = 0
    fireEvent.click(button(/Calculer/))
    fireEvent.click(button(/Définir comme cible/))
    await pause(200)
    await golden('total_invalide', { steps, callsOnceValid: [...calls] })
  })
})

describe('Stratégie — rééquilibrage', () => {
  it('calcule le rééquilibrage, du chargement au résultat', async () => {
    await open()
    const release = holdRequests(adapter)
    calls.length = 0
    fireEvent.click(button(/Calculer/))
    await pause(50)
    const loading = disabledControls(panel())
    release()
    await until(shown('Ordres de rééquilibrage suggérés'))
    await pause(100)
    const result = capture(calls, toasts, panel())
    fireEvent.change(inputs()[0], { target: { value: '30' } })
    calls.length = 0
    fireEvent.click(button(/Exporter en PDF/))
    await pause(200)
    const stale = { ordersShown: shown('Ordres de rééquilibrage suggérés')(), targets: targets(), callsOnExport: [...calls], toasts: [...toasts] }
    await golden('calcul', { loading, ...result, stale })
  })

  it('exporte le rééquilibrage en PDF', async () => {
    await open()
    await press(/Calculer/, shown('Ordres de rééquilibrage suggérés'))
    const exported = await press(/Exporter en PDF/, () => toasts.length > 0)
    routes['POST /reports/rebalancing/pdf'] = failure
    const failed = await press(/Exporter en PDF/, () => toasts.length > 0)
    await golden('export_reequilibrage', { exported, failed })
  })

  it('enregistre la cible pour le tableau de bord', async () => {
    await open(true)
    fireEvent.change(inputs()[0], { target: { value: '45' } })
    fireEvent.change(inputs()[5], { target: { value: '10' } })
    const saved = await press(/Définir comme cible/, () => toasts.length > 0 && urls().includes('GET /reports/rebalancing/targets') && urls().includes('GET /reports/rebalancing/drift'))
    routes['PUT /reports/rebalancing/targets'] = failure
    const failed = await press(/Définir comme cible/, () => toasts.length > 0)
    await golden('definir_cible', { saved, failed, targets: targets() })
  })

  it('annonce un portefeuille déjà aligné', async () => {
    routes['POST /reports/rebalancing'] = ok(ALIGNED)
    await open()
    await press(/Calculer/, shown(/déjà aligné/))
    await golden('deja_aligne', capture(calls, toasts, panel()))
  })

  it('relaie un calcul en échec', async () => {
    routes['POST /reports/rebalancing'] = failure
    await open()
    const failed = await press(/Calculer/, () => toasts.length > 0)
    await golden('calcul_echec', { ...failed, text: visibleText(panel()).slice(-4), disabled: disabledControls(panel()) })
  })
})
