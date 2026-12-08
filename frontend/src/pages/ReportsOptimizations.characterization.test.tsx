import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, golden, holdRequests, openReports, pause, recordingAdapter, shown, snapshot as capture, until } from '@/test/reportsHarness'
import {
  EMPTY_FEES,
  EMPTY_INCOME,
  NO_HARVEST,
  NOW,
  PARTIAL_GAINS,
  SECURITIES_ONLY,
  SMALL_PORTFOLIO,
  TAX_BY_YEAR,
  reportsRoutes,
} from '@/test/reportsFixtures'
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
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const panel = () => screen.getByRole('tabpanel')
const snapshot = () => capture(calls, toasts, panel())

const SECTIONS = [
  { tab: 'Frais', name: 'frais', route: 'GET /insights/fees', empty: EMPTY_FEES, ready: 'Total des frais', emptyText: 'Aucun frais enregistré' },
  { tab: 'Moins-values', name: 'tlh', route: 'GET /insights/tax-loss-harvesting', empty: NO_HARVEST, ready: 'Moins-values totales', emptyText: 'Aucune opportunité' },
  { tab: 'Revenus passifs', name: 'revenus', route: 'GET /insights/passive-income', empty: EMPTY_INCOME, ready: 'Total revenus passifs', emptyText: 'Aucun revenu passif enregistré' },
] as const

const READY: Record<string, string> = {
  ...Object.fromEntries(SECTIONS.map((s) => [s.tab, s.ready])),
  'Backtest DCA': 'Configuration du backtest DCA',
}

async function openSection(tab: string, ready: () => boolean) {
  await openReports('/reports?tab=optimisations', shown('Backtest DCA'))
  if (tab !== 'Frais') fireEvent.click(screen.getByRole('button', { name: tab }))
  await until(ready)
  await pause(200)
}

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

describe('Optimisations — sections', () => {
  for (const section of SECTIONS) {
    it(`${section.tab} : vue nominale`, async () => {
      await openSection(section.tab, shown(section.ready))
      await golden(section.name, snapshot())
    })

    it(`${section.tab} : aucune donnée`, async () => {
      routes[section.route] = ok(section.empty)
      await openSection(section.tab, () => urls().includes(section.route) && shown(section.emptyText)())
      await golden(`${section.name}_vide`, snapshot())
    })

    it(`${section.tab} : échec du chargement`, async () => {
      routes[section.route] = failure
      await openSection(section.tab, shown(/Impossible de charger/))
      await pause(200)
      await golden(`${section.name}_indisponible`, snapshot())
    })
  }
})

describe('Optimisations — navigation et cas limites', () => {
  it('passe d’une sous-section à l’autre et met l’adresse à jour', async () => {
    await openSection('Frais', shown('Total des frais'))
    const steps: Record<string, unknown>[] = []
    for (const tab of ['Moins-values', 'Revenus passifs', 'Backtest DCA', 'Frais']) {
      calls.length = 0
      fireEvent.click(screen.getByRole('button', { name: tab }))
      await until(shown(READY[tab]))
      const lines = visibleText(document.body)
      steps.push({ tab, first: visibleText(panel()).slice(4, 6), address: lines.filter((l) => l.startsWith('Adresse')), calls: urls() })
    }
    await golden('sous_sections', steps)
  })

  it('passe du chargement aux frais', async () => {
    const release = holdRequests(adapter)
    await openReports('/reports?tab=optimisations', shown('Backtest DCA'))
    const loading = visibleText(panel())
    release()
    await until(shown('Total des frais'))
    await golden('chargement_frais', { loading, calls })
  })

  it('omet le coût des frais sans valeur de portefeuille', async () => {
    routes['GET /dashboard'] = failure
    await openSection('Frais', () => shown('Total des frais')() && shown(/Valeur du portefeuille indisponible/)())
    await golden('frais_sans_valeur', snapshot())
  })

  it('masque le coût sur 10 ans quand les frais dépassent 5 % du portefeuille', async () => {
    routes['GET /dashboard'] = ok(SMALL_PORTFOLIO)
    await openSection('Frais', shown('Frais annualisés'))
    await golden('frais_drag_eleve', snapshot())
  })

  it('n’affiche aucune économie crypto sans synthèse fiscale', async () => {
    routes['GET /reports/tax/2026/summary'] = failure
    await openSection('Moins-values', () => shown('Moins-values totales')() && shown(/Synthèse fiscale 2026 indisponible/)())
    await golden('tlh_sans_synthese', snapshot())
  })

  it('n’affiche aucune économie crypto sans plus-value de l’année', async () => {
    routes['GET /reports/tax/2026/summary'] = ok({ ...TAX_BY_YEAR[2025], year: 2026 })
    await openSection('Moins-values', shown(/Aucune plus-value crypto imposable/))
    await golden('tlh_sans_plus_value', snapshot())
  })

  it('plafonne l’économie crypto en cours de liste', async () => {
    routes['GET /reports/tax/2026/summary'] = ok(PARTIAL_GAINS)
    await openSection('Moins-values', shown('Opportunités crypto'))
    await golden('tlh_plafond_partiel', snapshot())
  })

  it('ne présente que les titres sans position crypto en moins-value', async () => {
    routes['GET /insights/tax-loss-harvesting'] = ok(SECURITIES_ONLY)
    await openSection('Moins-values', shown(/Opportunités titres/))
    await golden('tlh_titres_seuls', snapshot())
  })
})
