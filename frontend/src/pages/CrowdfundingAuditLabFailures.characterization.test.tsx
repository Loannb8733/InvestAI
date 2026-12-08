import { afterEach, beforeAll, beforeEach, describe, it, onTestFinished, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer, type Reply } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { between, golden, openCrowdfunding, pause, shown, snapshot as capture, until } from '@/test/crowdfundingHarness'
import { NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import ANALYZE_STATIC from '@/test/crowdfunding/analyzeStatic.json'
import { drop, pdf, timingOut, withFileNames } from '@/test/crowdfunding/auditLab'
import { reduceMotion } from '@/test/render'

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
const ANALYZE = '/crowdfunding/analyze'
const analyzed = () => calls.filter((c) => c.url === ANALYZE)
const open = () => openCrowdfunding('/crowdfunding/audit-lab', shown(/Historique des audits/))
const card = (container: HTMLElement) =>
  between(capture(calls, toasts, container).text, 'PDF uniquement — max 5 fichiers, 10 MB chacun', 'Historique des audits (').slice(1)

const FAILURES: Record<string, Reply> = {
  pdf_vide: { status: 400, data: { detail: 'Aucun texte extractible des PDFs fournis' } },
  pas_un_pdf: { status: 400, data: { detail: "Fichier 'notes.txt' n'est pas un PDF" } },
  trop_de_fichiers: { status: 400, data: { detail: 'Maximum 5 fichiers autorisés' } },
  projet_d_un_autre: { status: 404, data: { detail: 'Projet non trouvé' } },
  serveur: { status: 500, data: { detail: 'boom' } },
  serveur_muet: { status: 500 },
}

async function analyzeOne(container: HTMLElement) {
  drop(pdf('deck.pdf'))
  await until(shown('deck.pdf'))
  calls.length = 0
  toasts.length = 0
  fireEvent.click(screen.getByRole('button', { name: /^Analyser/ }))
  await until(() => analyzed().length > 0 && !shown(/Analyse en cours/)())
  return { calls: analyzed(), toasts: [...toasts], card: card(container) }
}

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = adapter
  server.reset(crowdfundingRoutes())
  routes[`POST ${ANALYZE}`] = () => ({ status: 200, data: ANALYZE_STATIC })
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  http.defaults.adapter = adapter
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Audit Lab — échecs de l’analyse', () => {
  it('affiche le message du serveur, doublé ou non d’une notification', async () => {
    const result: Record<string, unknown> = {}
    for (const [name, reply] of Object.entries(FAILURES)) {
      routes[`POST ${ANALYZE}`] = () => reply
      result[name] = await analyzeOne(await open())
      cleanup()
    }
    await golden('audit_analyse_echecs', result)
  })

  it('annonce une clé IA manquante après deux nouvelles tentatives', async () => {
    routes[`POST ${ANALYZE}`] = () => ({ status: 503 })
    const container = await open()
    drop(pdf('deck.pdf'))
    await until(shown('deck.pdf'))
    calls.length = 0
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout'], shouldAdvanceTime: true, now: NOW })
    fireEvent.click(screen.getByRole('button', { name: /^Analyser/ }))
    for (const attempt of [1, 2]) {
      await until(() => analyzed().length === attempt)
      await vi.advanceTimersByTimeAsync(3000)
    }
    await until(() => shown(/Service IA indisponible/)())
    await golden('audit_analyse_indisponible', { calls: analyzed(), toasts, card: card(container) })
  })

  it('signale une analyse trop longue', async () => {
    http.defaults.adapter = timingOut(adapter, calls, ANALYZE)
    await golden('audit_analyse_delai', await analyzeOne(await open()))
  })

  it('s’effondre sur une erreur de validation structurée', async () => {
    routes[`POST ${ANALYZE}`] = () => ({
      status: 422,
      data: { detail: [{ input: null, loc: ['body', 'files'], msg: 'Field required', type: 'missing' }] },
    })
    const errors: string[] = []
    const swallow = (event: ErrorEvent) => {
      event.preventDefault()
      errors.push(event.error instanceof Error ? event.error.message : String(event.error))
    }
    window.addEventListener('error', swallow)
    onTestFinished(() => window.removeEventListener('error', swallow))
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const container = await open()
    drop(pdf('deck.pdf'))
    await until(shown('deck.pdf'))
    calls.length = 0
    fireEvent.click(screen.getByRole('button', { name: /^Analyser/ }))
    await until(() => toasts.length > 0)
    await pause(200)
    const crash = errors.some((e) => e.includes('Objects are not valid as a React child (found: object with keys {input, loc, msg, type})'))
    await golden('audit_analyse_validation', { calls: analyzed(), toasts, crash, text: capture(calls, toasts, container).text })
  })
})

describe('Audit Lab — contrôles côté navigateur', () => {
  it('écarte en silence les fichiers refusés', async () => {
    const cases: Record<string, File[][]> = {
      pas_un_pdf: [[pdf('notes.txt', 0.1, 'text/plain')]],
      trop_lourd: [[pdf('gros.pdf', 10.5)]],
      limite_de_taille: [[pdf('juste.pdf', 10)]],
      six_d_un_coup: [[1, 2, 3, 4, 5, 6].map((n) => pdf(`doc${n}.pdf`))],
      trois_puis_trois: [[1, 2, 3].map((n) => pdf(`a${n}.pdf`)), [1, 2, 3].map((n) => pdf(`b${n}.pdf`))],
      doublon: [[pdf('deck.pdf')], [pdf('deck.pdf')]],
      melange: [[pdf('deck.pdf'), pdf('notes.txt', 0.1, 'text/plain')]],
    }
    const result: Record<string, unknown> = {}
    for (const [name, drops] of Object.entries(cases)) {
      const container = await open()
      for (const files of drops) {
        drop(...files)
        await pause(300)
      }
      result[name] = { toasts: [...toasts], card: card(container) }
      cleanup()
    }
    await golden('audit_controles_navigateur', result)
  })
})
