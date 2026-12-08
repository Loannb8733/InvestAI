import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer, type Handler } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, golden, invalidated, openCrowdfunding, pause, shown, snapshot as capture, until } from '@/test/crowdfundingHarness'
import { NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import ANALYZE_LLM from '@/test/crowdfunding/analyzeLlm.json'
import ANALYZE_STATIC from '@/test/crowdfunding/analyzeStatic.json'
import { drop, pdf, withFileNames } from '@/test/crowdfunding/auditLab'
import { holdRequests } from '@/test/reportsHarness'
import { chooseOption, reduceMotion } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/radar', () => import('@/test/crowdfunding/auditRadar'))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer({ recordTimeout: true })
const { calls, routes } = server
const adapter = withFileNames(server.adapter, calls)
const snapshot = (container: HTMLElement) => capture(calls, toasts, container)
const analyzeButton = () => screen.getByRole('button', { name: /^Analyser|Analyse en cours/ })
const analyzed = () => calls.filter((c) => c.url === '/crowdfunding/analyze')
const open = () => openCrowdfunding('/crowdfunding/audit-lab', shown(/Historique des audits/))

const echoProject =
  (audit: Record<string, unknown>): Handler =>
  (config: InternalAxiosRequestConfig) => ({
    status: 200,
    data: { ...audit, project_id: (config.data as FormData).get('project_id') },
  })

async function dropped(...files: File[]) {
  drop(...files)
  await until(shown(files[files.length - 1].name))
}

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = adapter
  server.reset(crowdfundingRoutes())
  routes['POST /crowdfunding/analyze'] = echoProject(ANALYZE_STATIC)
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  http.defaults.adapter = adapter
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Audit Lab — sélection des PDF', () => {
  it('liste les PDF déposés, propose le rattachement et retire un fichier', async () => {
    const container = await open()
    await dropped(pdf('deck.pdf', 1.24), pdf('fici.pdf', 0.04))
    const deux = snapshot(container)
    fireEvent.click(screen.getByRole('button', { name: 'Retirer deck.pdf' }))
    await until(() => !shown('deck.pdf')())
    const un = snapshot(container).text
    fireEvent.click(screen.getByRole('button', { name: 'Retirer fici.pdf' }))
    await until(() => !shown('fici.pdf')())
    await golden('audit_selection', { deux, un, aucun: snapshot(container).text })
  })

  it('liste les projets proposés au rattachement', async () => {
    await open()
    await dropped(pdf('deck.pdf'))
    const combobox = screen.getByRole('combobox').textContent
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
    await until(() => screen.queryAllByRole('option').length > 0)
    const options = screen.getAllByRole('option').map((o) => o.textContent)
    await golden('audit_rattachement_options', { combobox, options })
  })
})

describe('Audit Lab — analyse', () => {
  it('analyse un PDF rattaché à un projet en montrant le chargement', async () => {
    const container = await open()
    await dropped(pdf('deck.pdf'))
    chooseOption(screen.getByRole('combobox'), 'Parking')
    await until(() => screen.getByRole('combobox').textContent === 'Parking')
    calls.length = 0
    const release = holdRequests(adapter)
    fireEvent.click(analyzeButton())
    await until(shown(/Analyse en cours/))
    const pendant = snapshot(container)
    release()
    await until(shown('Nouvelle analyse'))
    const resultat = snapshot(container)
    calls.length = 0
    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle analyse' }))
    await until(shown(/Glisse tes PDF/))
    await pause(200)
    await golden('audit_analyse_rattachee', { pendant, resultat, retour: snapshot(container), invalidated: [...invalidated] })
  })

  it('analyse deux PDF par IA sans rattachement', async () => {
    routes['POST /crowdfunding/analyze'] = echoProject(ANALYZE_LLM)
    const container = await open()
    await dropped(pdf('deck.pdf'), pdf('fici.pdf'))
    calls.length = 0
    fireEvent.click(analyzeButton())
    await until(shown('Nouvelle analyse'))
    await golden('audit_analyse_ia', { ...snapshot(container), invalidated: [...invalidated] })
  })

  it('garde les fichiers après un échec puis réussit au second essai', async () => {
    routes['POST /crowdfunding/analyze'] = failure
    const container = await open()
    await dropped(pdf('deck.pdf'))
    calls.length = 0
    fireEvent.click(analyzeButton())
    await until(() => analyzed().length === 1 && shown(/L’analyse a échoué/)())
    const echec = snapshot(container)
    routes['POST /crowdfunding/analyze'] = echoProject(ANALYZE_STATIC)
    calls.length = 0
    toasts.length = 0
    fireEvent.click(analyzeButton())
    await until(shown('Nouvelle analyse'))
    await golden('audit_analyse_reessai', { echec, reprise: { calls: [...calls], toasts: [...toasts] } })
  })
})
