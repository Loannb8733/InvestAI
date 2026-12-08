import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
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
import { NOW, reportsRoutes } from '@/test/reportsFixtures'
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
const loaded = shown('Cessions imposables')
const open = (ready = loaded) => openReports('/reports?tab=fiscal', ready)
const snapshot = (container: HTMLElement) => ({ ...capture(calls, toasts, container), downloads: [...downloads] })
const panel = () => screen.getByRole('tabpanel')
const reportButtons = () => within(panel()).getAllByRole('button', { name: /^(PDF|Excel)$/ })
const comboboxes = () => screen.getAllByRole('combobox')

function summaryText() {
  const lines = visibleText(panel())
  return lines.slice(0, lines.indexOf('Actifs numériques (2086)'))
}

function pick(combobox: HTMLElement, year: string) {
  fireEvent.keyDown(combobox, { key: 'Enter' })
  const options = screen.getAllByRole('option').map((option) => option.textContent?.trim())
  fireEvent.keyDown(screen.getByRole('option', { name: year }), { key: 'Enter' })
  return options
}

async function download(button: HTMLElement) {
  calls.length = 0
  toasts.length = 0
  downloads.length = 0
  fireEvent.click(button)
  const during = disabledControls(panel())
  await until(() => toasts.length > 0)
  await pause(100)
  return { during, calls: [...calls], downloads: [...downloads], toasts: [...toasts] }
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

describe('Fiscalité — synthèse 2086', () => {
  it('affiche la synthèse de l’année et les déclarations', async () => {
    const { container } = await open()
    const names = comboboxes().map((c) => c.getAttribute('aria-label') ?? c.getAttribute('aria-labelledby') ?? '(sans nom)')
    await golden('vue_fiscale', { comboboxes: names, ...snapshot(container) })
  })

  it('passe du chargement à la synthèse', async () => {
    const release = holdRequests(adapter)
    const { container } = await open(shown(/Synthèse fiscale/))
    const loading = visibleText(container)
    release()
    await until(loaded)
    await golden('chargement_fiscal', { loading, loaded: summaryText() })
  })

  it('change d’année : moins-value nette puis année exonérée', async () => {
    routes['GET /reports/available-years'] = ok({ years: [2026, 2025, 2024, 2021] })
    await open()
    const years: Record<string, unknown> = {}
    for (const year of ['2025', '2024', '2021']) {
      calls.length = 0
      const options = pick(screen.getByRole('combobox', { name: 'Année fiscale' }), year)
      await until(() => shown(`Synthèse fiscale ${year}`)() && loaded())
      years[year] = { options, calls: [...calls], text: summaryText() }
    }
    await golden('synthese_annees', years)
  })

  it('signale la synthèse en échec', async () => {
    routes['GET /reports/tax/2026/summary'] = failure
    const { container } = await open(shown(/Impossible de charger ta synthèse fiscale/))
    await pause(300)
    await golden('synthese_indisponible', { ...snapshot(container), skeletons: container.querySelectorAll('.animate-pulse').length })
  })
})

describe('Fiscalité — déclarations', () => {
  it('signale la liste des années indisponible puis réessaie', async () => {
    routes['GET /reports/available-years'] = failure
    const { container } = await open(() => loaded() && shown(/Seule l'année courante/)())
    await pause(200)
    const failed = { ...snapshot(container), options: pick(comboboxes()[1], '2026') }
    routes['GET /reports/available-years'] = reportsRoutes()['GET /reports/available-years']
    calls.length = 0
    toasts.length = 0
    fireEvent.click(screen.getAllByRole('button', { name: 'Réessayer' })[0])
    await until(() => !shown(/Seule l'année courante/)())
    await golden('annees_indisponibles', { failed, retry: { ...snapshot(container), options: pick(comboboxes()[1], '2026') } })
  })

  it('télécharge la déclaration 2086 de l’année choisie', async () => {
    await open()
    const options = pick(comboboxes()[1], '2025')
    await pause(100)
    const pdf = await download(reportButtons()[0])
    const excel = await download(reportButtons()[1])
    await golden('declaration_2086', { options, comboboxes: comboboxes().length, pdf, excel })
  })

  it('désactive les exports valeurs mobilières non disponibles', async () => {
    await open()
    calls.length = 0
    fireEvent.click(reportButtons()[2])
    fireEvent.click(reportButtons()[3])
    await pause(300)
    await golden('valeurs_mobilieres', { calls: [...calls], toasts: [...toasts], disabled: disabledControls(panel()) })
  })

  it('relaie une déclaration 2086 en échec', async () => {
    routes['GET /reports/tax/2026/pdf'] = failure
    await open()
    const pdf = await download(reportButtons()[0])
    await golden('declaration_echec', { ...pdf, disabled: disabledControls(panel()) })
  })
})

describe('Fiscalité — synthèse partagée', () => {
  it('réutilise la synthèse de l’année pour le TLH sans la redemander', async () => {
    await open()
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Optimisations' }))
    await until(shown('Backtest DCA'))
    fireEvent.click(screen.getByRole('button', { name: 'Moins-values' }))
    await until(shown('Moins-values totales'))
    const summaries = calls.filter((c) => c.url.startsWith('/reports/tax/') && c.url.endsWith('/summary'))
    await golden('synthese_partagee', { summaries, calls: calls.map((c) => `${c.method} ${c.url}`) })
  })
})
