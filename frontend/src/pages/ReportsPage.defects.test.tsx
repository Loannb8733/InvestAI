import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import {
  captureDownloads,
  failure,
  openReports,
  pause,
  recordingAdapter,
  selectedTab,
  shown,
  until,
  type Download,
} from '@/test/reportsHarness'
import { NOW, TAX_BY_YEAR, reportsRoutes } from '@/test/reportsFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import ReportsPage from './ReportsPage'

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
const RETRY_LATER = 'Le serveur n’a pas répondu. Réessaie dans un instant.'
const text = () => visibleText(document.body).join(' ')
const address = () => visibleText(document.body).filter((line) => line.startsWith('Adresse'))
const exportsReady = shown(/Historique des transactions/i)
const summaryReady = shown('Cessions imposables')
const panel = () => screen.getByRole('tabpanel')
const panelButtons = (name: RegExp) => within(panel()).getAllByRole('button', { name })
const openFiscal = (ready = summaryReady) => openReports('/reports?tab=fiscal', ready)

async function clickAndSettle(button: HTMLElement) {
  toasts.length = 0
  fireEvent.click(button)
  await until(() => toasts.length > 0)
  await pause(300)
}

async function openWithBack(entry: string) {
  const Where = () => <p>{`Adresse : ${useLocation().pathname}${useLocation().search}`}</p>
  const Back = () => {
    const navigate = useNavigate()
    return <button onClick={() => navigate(-1)}>Retour</button>
  }
  renderWithQuery(
    <MemoryRouter initialEntries={['/', entry]} initialIndex={1}>
      <Routes>
        <Route path="/" element={<p>Accueil</p>} />
        <Route path="/reports" element={<><ReportsPage /><Where /><Back /></>} />
      </Routes>
    </MemoryRouter>,
  )
  await until(() => screen.queryAllByRole('tab').length === 4)
}

function pickSummaryYear(year: string) {
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Année fiscale' }), { key: 'Enter' })
  const options = screen.getAllByRole('option').map((option) => option.textContent?.trim())
  fireEvent.keyDown(screen.getByRole('option', { name: year }), { key: 'Enter' })
  return options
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

describe('Rapports — adresse', () => {
  it('inscrit l’onglet choisi dans l’adresse', async () => {
    await openReports('/reports', exportsReady)
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Fiscalité' }))
    await until(summaryReady)
    expect(address()).toEqual(['Adresse : /reports?tab=fiscal'])
  })

  it('corrige un onglet mal cassé ou inconnu dans l’adresse', async () => {
    const misCased = await openReports('/reports?tab=Fiscal', summaryReady)
    expect(selectedTab()).toEqual(['Fiscalité'])
    expect(address()).toEqual(['Adresse : /reports?tab=fiscal'])
    misCased.unmount()
    await openReports('/reports?tab=inconnu', exportsReady)
    expect(selectedTab()).toEqual(['Exports'])
    expect(address()).toEqual(['Adresse : /reports'])
  })

  it('revient à l’onglet précédent avec le retour arrière', async () => {
    await openWithBack('/reports')
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Fiscalité' }))
    await until(summaryReady)
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Stratégie' }))
    await until(() => selectedTab()[0] === 'Stratégie')
    fireEvent.click(screen.getByRole('button', { name: 'Retour' }))
    await until(summaryReady)
    expect(selectedTab()).toEqual(['Fiscalité'])
    expect(address()).toEqual(['Adresse : /reports?tab=fiscal'])
  })

  it('revient à la sous-section précédente, sans doublon pour un clic répété', async () => {
    await openWithBack('/reports?tab=optimisations&section=revenus')
    await until(shown('Total revenus passifs'))
    fireEvent.click(screen.getByRole('button', { name: 'Backtest DCA' }))
    await until(shown('Configuration du backtest DCA'))
    fireEvent.click(screen.getByRole('button', { name: 'Backtest DCA' }))
    await pause(100)
    fireEvent.click(screen.getByRole('button', { name: 'Retour' }))
    await until(shown('Total revenus passifs'))
    expect(address()).toEqual(['Adresse : /reports?tab=optimisations&section=revenus'])
  })

  it('garde les autres paramètres de l’adresse en changeant d’onglet', async () => {
    await openReports('/reports?tab=exports&source=menu', exportsReady)
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Fiscalité' }))
    await until(summaryReady)
    expect(address()).toEqual(['Adresse : /reports?tab=fiscal&source=menu'])
  })

  it('ouvre la sous-section d’Optimisations portée par l’adresse', async () => {
    await openReports('/reports?tab=optimisations&section=backtest', shown('Configuration du backtest DCA'))
    expect(screen.getByRole('button', { name: 'Backtest DCA' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Frais' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Revenus passifs' }))
    await until(shown('Total revenus passifs'))
    expect(address()).toEqual(['Adresse : /reports?tab=optimisations&section=revenus'])
  })
})

describe('Exports — une information par échec', () => {
  it('annonce un export en échec une seule fois', async () => {
    routes['GET /reports/performance/pdf'] = failure
    await openReports('/reports', exportsReady)
    await clickAndSettle(panelButtons(/^PDF$/)[0])
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Téléchargement impossible', description: RETRY_LATER }])
  })

  it('explique un export introuvable', async () => {
    routes['GET /reports/transactions/csv'] = () => ({ status: 404, data: { detail: 'Not Found' } })
    await openReports('/reports', exportsReady)
    await clickAndSettle(panelButtons(/^CSV$/)[0])
    expect(toasts).toHaveLength(1)
    expect(String(toasts[0].description)).toMatch(/introuvable/)
    expect(String(toasts[0].description)).not.toContain('Not Found')
  })

  it('nomme les fichiers de façon cohérente avec la date locale', async () => {
    const runnerZone = process.env.TZ
    process.env.TZ = 'Europe/Paris'
    vi.setSystemTime(new Date('2026-10-16T22:30:00Z'))
    try {
      expect(new Date().getDate()).toBe(17)
      await openReports('/reports', exportsReady)
      for (const name of [/^PDF$/, /^Excel$/]) {
        for (const button of panelButtons(name)) await clickAndSettle(button)
      }
      await clickAndSettle(panelButtons(/^CSV$/)[0])
    } finally {
      process.env.TZ = runnerZone
    }
    expect(downloads.map((d) => d.file)).toEqual([
      'rapport_performance_2026-10-17.pdf',
      'rapport_transactions_2026-10-17.pdf',
      'rapport_performance_2026-10-17.xlsx',
      'rapport_transactions_2026-10-17.xlsx',
      'rapport_transactions_2026-10-17.csv',
    ])
  })
})

describe('Fiscalité — échecs', () => {
  it('annonce une déclaration 2086 en échec une seule fois', async () => {
    routes['GET /reports/tax/2026/pdf'] = failure
    await openFiscal()
    await clickAndSettle(panelButtons(/^PDF$/)[0])
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Déclaration non téléchargée', description: RETRY_LATER }])
  })

  it('garde discrète la liste des années indisponible', async () => {
    routes['GET /reports/available-years'] = failure
    await openFiscal(() => summaryReady() && shown(/Seule l'année courante/)())
    await pause(300)
    expect(toasts).toEqual([])
  })

  it('remplace le squelette d’une synthèse en échec par un message et Réessayer', async () => {
    routes['GET /reports/tax/2026/summary'] = failure
    const { container } = await openFiscal(shown(/Impossible de charger ta synthèse fiscale/))
    await pause(300)
    expect(toasts).toEqual([])
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(0)
    routes['GET /reports/tax/2026/summary'] = ok(TAX_BY_YEAR[2026])
    fireEvent.click(within(panel()).getAllByRole('button', { name: 'Réessayer' })[0])
    await until(summaryReady)
  })
})

describe('Fiscalité — valeurs mobilières', () => {
  it('désactive les exports « bientôt disponibles » sans rien envoyer', async () => {
    await openFiscal()
    let card = screen.getByText(/Valeurs mobilières.*Bientôt disponible/i)
    while (within(card).queryAllByRole('button').length === 0) card = card.parentElement as HTMLElement
    const buttons = within(card).getAllByRole('button', { name: /^(PDF|Excel)$/ })
    expect(buttons.map((b) => (b as HTMLButtonElement).disabled)).toEqual([true, true])
    calls.length = 0
    for (const button of buttons) fireEvent.click(button)
    await pause(300)
    expect(calls).toEqual([])
    expect(toasts).toEqual([])
  })

  it('n’écrit aucun taux de prélèvement en dur', async () => {
    await openFiscal()
    expect(text()).not.toMatch(/30\s?%/)
  })
})

describe('Fiscalité — synthèse', () => {
  it('ne présente pas une année exonérée comme imposable', async () => {
    await openFiscal()
    pickSummaryYear('2024')
    await until(shown('Synthèse fiscale 2024'))
    await pause(200)
    expect(text()).not.toMatch(/imposable 42,50/)
    expect(text()).not.toContain('PV nette imposable')
    expect(text()).not.toContain('abattement')
  })

  it('propose les années de l’API', async () => {
    await openFiscal()
    expect(pickSummaryYear('2025')).toEqual(['2026', '2025', '2024'])
  })

  it('calcule l’année courante à l’affichage', async () => {
    vi.setSystemTime(new Date('2027-01-05T12:00:00Z'))
    routes['GET /reports/available-years'] = ok({ years: [2027, 2026] })
    routes['GET /reports/tax/2027/summary'] = ok({ ...TAX_BY_YEAR[2026], year: 2027 })
    await openFiscal(shown('Synthèse fiscale 2027'))
    expect(calls.map((c) => c.url)).toContain('/reports/tax/2027/summary')
  })

  it('nomme chaque sélecteur d’année distinctement', async () => {
    await openFiscal()
    const names = screen.getAllByRole('combobox').map((c) => c.getAttribute('aria-label') ?? '')
    expect(names.every((name) => name.length > 0)).toBe(true)
    expect(new Set(names).size).toBe(names.length)
  })
})

describe('Rapports — français et tutoiement', () => {
  it('tutoie, sans jargon ni majuscules de titre', async () => {
    await openReports('/reports', exportsReady)
    const exportsText = text()
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Fiscalité' }))
    await until(summaryReady)
    pickSummaryYear('2025')
    await until(shown('Synthèse fiscale 2025'))
    await pause(200)
    const all = `${exportsText} ${text()}`
    for (const word of [/\bvos\b/i, /\bvotre\b/i, /Générez/, /consultez/i, /Flat Tax/, /crypto→fiat/, /\bMV\b/, /\bPV\b/]) {
      expect(all).not.toMatch(word)
    }
    for (const title of ['Rapport de Performance', 'Historique des Transactions', 'Actifs Numériques', 'Valeurs Mobilières']) {
      expect(all).not.toContain(title)
    }
  })
})
