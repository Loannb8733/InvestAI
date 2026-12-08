import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, golden, openCrowdfunding, pause, shown, snapshot as capture, until } from '@/test/crowdfundingHarness'
import { AUDITS, DASHBOARD, NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import ANALYZE_LLM from '@/test/crowdfunding/analyzeLlm.json'
import DASHBOARD_EMPTY from '@/test/crowdfunding/dashboardEmpty.json'
import { reduceMotion } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/radar', () => import('@/test/crowdfunding/auditRadar'))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const snapshot = (container: HTMLElement) => capture(calls, toasts, container)

const LINKED = {
  ...ANALYZE_LLM,
  id: '00000000-0000-4000-8000-000000000002',
  project_id: DASHBOARD.projects[0].id,
  created_at: '2026-09-15T08:30:00Z',
  diversification_impact: 'degrade',
  correlation_score: 0.72,
}

const SPARSE = {
  ...AUDITS[0],
  id: '00000000-0000-4000-8000-000000000003',
  file_names: ['fici.pdf'],
  project_name: null,
  verdict: 'VERDICT_INCONNU_DU_BACKEND',
  analysis_source: null,
  tri: null,
  duration_min: null,
  duration_max: 12,
  collection_amount: null,
  margin_percent: null,
  ltv: null,
  ltc: null,
  risk_score: null,
  suggested_investment: null,
  investment_simulation: null,
  points_forts: [],
  points_vigilance: [],
  red_flags: [],
  guarantees: [{ type: 'Caution', rank: null, description: 'Caution personnelle du dirigeant', strength: 'moyenne' }],
  admin_status: 'PC purgé',
  diversification_impact: null,
  correlation_score: null,
  portfolio_concentration: null,
  score_operator: null,
  score_location: null,
  score_guarantees: null,
  score_risk_return: null,
  score_admin: null,
}

const listed = () => shown(/Historique des audits/)()
const open = (ready = listed) => openCrowdfunding('/crowdfunding/audit-lab', ready)
const toggleHistory = () => fireEvent.click(screen.getByText(/Historique des audits/))

async function openAudit(label: string) {
  toggleHistory()
  await until(shown(label))
  calls.length = 0
  fireEvent.click(screen.getByText(label))
  await until(shown('Nouvelle analyse'))
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(crowdfundingRoutes())
  routes['GET /crowdfunding/audits'] = ok([AUDITS[0], LINKED, SPARSE])
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Audit Lab — historique', () => {
  it('affiche la zone de dépôt et l’historique replié', async () => {
    const container = await open()
    await pause(200)
    await golden('audit_vue_initiale', snapshot(container))
  })

  it('déplie puis replie l’historique', async () => {
    const container = await open()
    toggleHistory()
    await until(shown('Les Tilleuls'))
    const deplie = snapshot(container)
    toggleHistory()
    await until(() => !shown('Les Tilleuls')())
    await golden('audit_historique', { deplie, replie: snapshot(container).text })
  })

  it('dit qu’il n’y a encore aucun audit', async () => {
    routes['GET /crowdfunding/audits'] = ok([])
    routes['GET /crowdfunding/dashboard'] = ok(DASHBOARD_EMPTY)
    const container = await open(shown('Audit Lab'))
    await pause(300)
    await golden('audit_vide', snapshot(container))
  })

  it('signale localement un historique et un portefeuille illisibles', async () => {
    routes['GET /crowdfunding/audits'] = failure
    routes['GET /crowdfunding/dashboard'] = failure
    const container = await open(shown('Audit Lab'))
    await until(shown(/Impossible de charger l’historique/))
    await golden('audit_erreur', snapshot(container))
  })
})

describe('Audit Lab — lecture d’un audit', () => {
  it('lit un audit statique avec sa simulation', async () => {
    const container = await open()
    await openAudit('Analyse statique (sans IA)')
    await golden('audit_lecture_statique', snapshot(container))
  })

  it('lit un audit IA rattaché à un projet, avec garanties et signaux d’alerte', async () => {
    const container = await open()
    await openAudit('Les Tilleuls')
    await golden('audit_lecture_ia', snapshot(container))
  })

  it('lit un audit aux données manquantes et au verdict inconnu du backend', async () => {
    const container = await open()
    await openAudit('fici.pdf')
    await golden('audit_lecture_lacunaire', snapshot(container))
  })

  it('revient à la zone de dépôt avec Nouvelle analyse', async () => {
    const container = await open()
    await openAudit('Les Tilleuls')
    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle analyse' }))
    await until(shown(/Glisse tes PDF/))
    await golden('audit_nouvelle_analyse', snapshot(container))
  })
})
