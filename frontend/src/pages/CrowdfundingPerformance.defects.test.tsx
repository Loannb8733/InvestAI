import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, openCrowdfunding, pause, shown, until } from '@/test/crowdfundingHarness'
import { holdRequests } from '@/test/reportsHarness'
import { NOW, PERFORMANCE, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import { reduceMotion } from '@/test/render'

type BarProps = { data: Array<Record<string, string | number>>; indexBy: string; axisLeft?: { format?: (v: number) => string } }

vi.hoisted(async () => {
  const { NOW: now } = await import('@/test/crowdfundingFixtures')
  vi.useFakeTimers({ toFake: ['Date'], now })
})
const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/bar', () => ({
  ResponsiveBar: ({ data, indexBy, axisLeft }: BarProps) => (
    <p>{`Barres (axe ${axisLeft?.format?.(1000)}) ${data.map((d) => d[indexBy]).join(' ; ')}`}</p>
  ),
}))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const loaded = () => shown('Détail par projet')() && shown(/^À réconcilier/)()
const open = (ready = loaded) => openCrowdfunding('/crowdfunding?tab=performance', ready)
const text = () => visibleText(document.body).join(' ')
const taxCalls = () => calls.filter((c) => c.url === '/crowdfunding/tax-report')
const row = (name: string) => screen.getByText(name).closest('tr') as HTMLElement

function pickYear(year: string) {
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
  http.defaults.adapter = server.adapter
  server.reset(crowdfundingRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Performance — chargement et échecs', () => {
  it('17. annonce le chargement', async () => {
    const release = holdRequests(server.adapter)
    const container = await open(() => screen.queryAllByRole('tab').length === 3)
    await pause(200)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(screen.getByText('Chargement de la performance…')).toBeInTheDocument()
    release()
    await until(loaded)
  })

  it('19. signale la fiscalité en échec sans la maquiller en année vide', async () => {
    routes['GET /crowdfunding/tax-report'] = failure
    await open(shown('Impossible de charger la fiscalité 2026'))
    await pause(300)
    expect(toasts).toEqual([])
    expect(text()).not.toContain('Aucun versement enregistré')
    const alert = screen.getByRole('alert')
    routes['GET /crowdfunding/tax-report'] = crowdfundingRoutes()['GET /crowdfunding/tax-report']
    fireEvent.click(within(alert).getByRole('button', { name: 'Réessayer' }))
    await until(loaded)
  })

  it('20. signale la performance en échec une seule fois, sans demander la fiscalité', async () => {
    routes['GET /crowdfunding/performance'] = failure
    await open(shown('Réessayer'))
    await pause(300)
    expect(toasts).toEqual([])
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(text()).not.toMatch(/La requête a échoué|Vérifiez/)
    expect(taxCalls()).toEqual([])
  })

  it('20. ne demande pas la fiscalité sans projet', async () => {
    routes['GET /crowdfunding/performance'] = ok({ projects: [] })
    await open(shown('Aucun projet à analyser'))
    await pause(300)
    expect(taxCalls()).toEqual([])
  })

  it('30. propose d’ajouter un projet depuis l’état vide', async () => {
    routes['GET /crowdfunding/performance'] = ok({ projects: [] })
    await open(shown('Aucun projet à analyser'))
    expect(screen.getByRole('link', { name: /Ajouter un projet/ })).toHaveAttribute('href', '/crowdfunding?tab=projects')
    expect(text()).not.toMatch(/\bvos\b|\bvotre\b/i)
  })
})

describe('Performance — synthèse et détail', () => {
  it('21. compare le XIRR au taux contractuel du même périmètre', async () => {
    await open()
    expect(screen.getByRole('group', { name: 'XIRR moyen pondéré' })).toHaveTextContent(/vs taux contractuel moyen 9,90 %/)
  })

  it('21. ne compare rien sans XIRR calculable', async () => {
    routes['GET /crowdfunding/performance'] = ok({ projects: PERFORMANCE.projects.map((p) => ({ ...p, realized_xirr: null, xirr_gap: null })) })
    await open()
    const xirr = screen.getByRole('group', { name: 'XIRR moyen pondéré' })
    expect(xirr).toHaveTextContent('aucun projet n’a encore de XIRR calculable')
    expect(xirr).not.toHaveTextContent('vs taux contractuel')
  })

  it('22-23. écrit pourcentages, signes et montants à la française', async () => {
    await open()
    expect(row('Hôtel Lac')).toHaveTextContent(/−87,67 %/)
    expect(row('Hôtel Lac')).toHaveTextContent(/12 %/)
    expect(row('Bureaux Part-Dieu')).toHaveTextContent(/75,3 %/)
    expect(row('Résidence des Tilleuls')).toHaveTextContent(/52,2 %/)
    expect(text()).toMatch(/8 % des intérêts projetés/)
    expect(text()).toMatch(/axe 1 000 €/)
  })

  it('24. affiche le statut réel de chaque projet', async () => {
    await open()
    expect(within(row('Hôtel Lac')).getByText('Défaut')).toBeInTheDocument()
    expect(within(row('Lofts Canal')).getByText('Terminé')).toBeInTheDocument()
    expect(within(row('Bureaux Part-Dieu')).getByText('En retard')).toBeInTheDocument()
    expect(within(row('Parking')).getByText('Actif')).toBeInTheDocument()
  })

  it('25. compte les projets dans les temps en français', async () => {
    await open()
    const card = screen.getByRole('group', { name: 'Projets dans les temps' })
    expect(card).toHaveTextContent('2/4')
    expect(card).toHaveTextContent('2 projets en retard')
    expect(text()).not.toMatch(/On Track|\(s\)/)
  })

  it('25. dit qu’il n’y a aucun projet actif', async () => {
    routes['GET /crowdfunding/performance'] = ok({ projects: PERFORMANCE.projects.map((p) => ({ ...p, status: 'completed' })) })
    await open()
    expect(screen.getByRole('group', { name: 'Projets dans les temps' })).toHaveTextContent('aucun projet actif')
  })

  it('26. garde le nom complet des projets dans le graphique', async () => {
    await open()
    expect(screen.getByText(/^Barres/)).toHaveTextContent('Résidence des Tilleuls')
  })
})

describe('Performance — fiscalité', () => {
  it('27. propose les années des projets et calcule l’année courante au rendu', async () => {
    vi.setSystemTime(new Date('2027-01-05T12:00:00Z'))
    await open(() => shown('Détail par projet')() && shown(/Fiscalité 2027/)())
    expect(taxCalls().map((c) => c.params)).toEqual([{ year: 2027 }])
    expect(pickYear('2026')).toEqual(['2027', '2026', '2025', '2024'])
  })

  it('28. écrit « Total » et aucun taux de PFU en dur', async () => {
    await open()
    expect(text()).toContain('Total')
    expect(text()).not.toContain('TOTAL')
    expect(text()).not.toMatch(/(^|[^\d,])30\s?%/)
    expect(text()).not.toContain('12,8 %')
  })

  it('29. rend accessibles l’écart de retenue et le XIRR non calculable', async () => {
    await open()
    expect(screen.getByRole('button', { name: 'Écart de retenue pour Anaxago' })).toBeInTheDocument()
    expect(screen.getByText('(écart avec le PFU théorique)')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'XIRR non calculable : calculable après 30 jours et premiers flux' }).length).toBeGreaterThan(0)
  })
})
