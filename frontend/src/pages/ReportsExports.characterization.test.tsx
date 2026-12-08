import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import {
  captureDownloads,
  disabledControls,
  failure,
  golden,
  openReports,
  pause,
  selectedTab,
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
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const fourTabs = () => screen.queryAllByRole('tab').length === 4
const address = () => visibleText(document.body).filter((line) => line.startsWith('Adresse'))
const snapshot = (container: HTMLElement) => ({ ...capture(calls, toasts, container), downloads: [...downloads] })
const exportButtons = () => screen.getAllByRole('button', { name: /^(PDF|Excel|CSV)$/ })
const LABELS = ['Performance PDF', 'Performance Excel', 'Transactions PDF', 'Transactions Excel', 'Transactions CSV']

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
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

describe('Rapports — page et onglets', () => {
  it('ouvre l’onglet Exports par défaut', async () => {
    const { container } = await openReports('/reports', shown('Historique des transactions'))
    await pause(200)
    await golden('vue_exports', { tab: selectedTab(), ...snapshot(container) })
  })

  it('suit les liens profonds ?tab=, y compris une valeur inconnue', async () => {
    const entries = ['/reports?tab=exports', '/reports?tab=fiscal', '/reports?tab=strategy', '/reports?tab=optimisations', '/reports?tab=inconnu', '/reports?tab=Fiscal', '/reports?tab=']
    const result: Record<string, unknown> = {}
    for (const entry of entries) {
      calls.length = 0
      const view = await openReports(entry, fourTabs)
      await pause(300)
      result[entry] = { tab: selectedTab(), panel: visibleText(screen.getByRole('tabpanel')).slice(0, 4), calls: urls(), address: address() }
      view.unmount()
    }
    await golden('liens_profonds', result)
  })

  it('bascule d’onglet et l’inscrit dans l’adresse', async () => {
    await openReports('/reports?tab=fiscal', shown(/Synthèse fiscale/))
    await pause(200)
    const steps: Record<string, unknown>[] = []
    for (const name of ['Stratégie', 'Optimisations', 'Exports', 'Fiscalité']) {
      calls.length = 0
      fireEvent.mouseDown(screen.getByRole('tab', { name }))
      await pause(300)
      steps.push({ clicked: name, tab: selectedTab(), address: address(), calls: urls() })
    }
    await golden('bascule_onglets', steps)
  })
})

describe('Rapports — exports', () => {
  it('télécharge chaque export et bloque les boutons pendant le téléchargement', async () => {
    await openReports('/reports', shown('Historique des transactions'))
    await pause(200)
    const result: Record<string, unknown> = {}
    for (const [index, label] of LABELS.entries()) {
      calls.length = 0
      toasts.length = 0
      downloads.length = 0
      fireEvent.click(exportButtons()[index])
      const during = disabledControls()
      await until(() => toasts.length > 0)
      result[label] = { during, after: disabledControls(), calls: [...calls], downloads: [...downloads], toasts: [...toasts] }
    }
    await golden('exports_telechargements', result)
  })

  it('relaie un export en échec', async () => {
    routes['GET /reports/performance/pdf'] = failure
    routes['GET /reports/transactions/csv'] = () => ({ status: 404, data: { detail: 'Not Found' } })
    await openReports('/reports', shown('Historique des transactions'))
    await pause(200)
    const result: Record<string, unknown> = {}
    for (const [label, index] of [['Performance PDF (500)', 0], ['Transactions CSV (404)', 4]] as const) {
      calls.length = 0
      toasts.length = 0
      fireEvent.click(exportButtons()[index])
      await until(() => toasts.length > 0)
      await pause(200)
      result[label] = { calls: [...calls], downloads: [...downloads], toasts: [...toasts], disabled: disabledControls() }
    }
    await golden('exports_echec', result)
  })
})
