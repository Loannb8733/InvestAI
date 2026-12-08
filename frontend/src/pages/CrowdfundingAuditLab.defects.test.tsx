import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import type { AxiosAdapter } from 'axios'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText, type Reply } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { disabledControls, failure, invalidated, openCrowdfunding, pause, shown, until } from '@/test/crowdfundingHarness'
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
const text = () => visibleText(document.body).join(' ')
const alerts = () => screen.queryAllByRole('alert').map((a) => a.textContent ?? '')
const open = (ready = shown(/Historique des audits/)) => openCrowdfunding('/crowdfunding/audit-lab', ready)
const busy = () => screen.queryAllByText(/Analyse en cours/).length > 0

async function analyze(reply?: Reply) {
  if (reply) routes[`POST ${ANALYZE}`] = () => reply
  await open()
  drop(pdf('deck.pdf'))
  await until(shown('deck.pdf'))
  toasts.length = 0
  fireEvent.click(screen.getByRole('button', { name: /^Analyser/ }))
  await until(() => calls.some((c) => c.url === ANALYZE) && !busy())
  await pause(100)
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
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Audit Lab — défauts de l’analyse', () => {
  it('1. lit le message d’une erreur de validation structurée sans planter', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await analyze({ status: 422, data: { detail: [{ loc: ['body', 'files'], msg: 'Field required', type: 'missing' }] } })
    expect(alerts()).toEqual([expect.stringContaining('Field required')])
    expect(text()).toContain('Audit Lab')
  })

  it('2. donne une seule information par échec', async () => {
    const replies: Reply[] = [
      { status: 400, data: { detail: 'Aucun texte extractible des PDFs fournis' } },
      { status: 404, data: { detail: 'Projet non trouvé' } },
      { status: 500, data: { detail: 'boom' } },
    ]
    for (const reply of replies) {
      await analyze(reply)
      expect({ toasts, alerts: alerts().length }).toEqual({ toasts: [], alerts: 1 })
      cleanup()
    }
    http.defaults.adapter = timingOut(adapter, calls, ANALYZE)
    await analyze()
    expect({ toasts, alerts: alerts() }).toEqual({ toasts: [], alerts: [expect.stringContaining('trop de temps')] })
  })

  it('3. annonce un service indisponible une seule fois, sans nom de fournisseur', async () => {
    routes[`POST ${ANALYZE}`] = () => ({ status: 503 })
    await open()
    drop(pdf('deck.pdf'))
    await until(shown('deck.pdf'))
    toasts.length = 0
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout'], shouldAdvanceTime: true, now: NOW })
    fireEvent.click(screen.getByRole('button', { name: /^Analyser/ }))
    for (let i = 0; i < 3; i += 1) await vi.advanceTimersByTimeAsync(3000)
    await until(() => alerts().length > 0)
    expect(toasts).toEqual([])
    expect(alerts()).toEqual([expect.stringMatching(/indisponible/)])
    expect(text()).not.toMatch(/Anthropic|Groq/)
  })

  it('4. montre un état d’erreur local avec Réessayer quand le chargement échoue', async () => {
    routes['GET /crowdfunding/audits'] = failure
    routes['GET /crowdfunding/dashboard'] = failure
    await open(() => alerts().length > 0)
    expect(toasts).toEqual([])
    expect(alerts().join(' ')).toMatch(/historique des audits/)
    routes['GET /crowdfunding/audits'] = ok([ANALYZE_STATIC])
    fireEvent.click(screen.getAllByRole('button', { name: 'Réessayer' }).at(-1) as HTMLElement)
    await until(shown(/Historique des audits \(1\)/))
  })

  it('5. dit qu’il n’y a encore aucun audit', async () => {
    routes['GET /crowdfunding/audits'] = ok([])
    await open(shown(/Aucun audit pour l’instant/))
  })

  it('6. rafraîchit l’historique après une analyse réussie', async () => {
    await analyze()
    expect(invalidated).toContain('audits')
  })

  it('7. explique chaque fichier écarté et refuse les doublons', async () => {
    await open()
    drop(pdf('notes.txt', 0.1, 'text/plain'), pdf('gros.pdf', 10.5))
    await until(shown(/gros\.pdf : plus de 10 Mo/))
    expect(text()).toContain('notes.txt : ce n’est pas un PDF.')
    drop(...[1, 2, 3, 4, 5, 6].map((n) => pdf(`doc${n}.pdf`)))
    await until(shown('doc6.pdf : 5 fichiers maximum.'))
    fireEvent.click(screen.getByRole('button', { name: 'Retirer doc5.pdf' }))
    drop(pdf('doc1.pdf'))
    await until(shown('doc1.pdf : déjà ajouté.'))
    expect(screen.getAllByText('doc1.pdf')).toHaveLength(1)
  })

  it('8. bloque retrait, rattachement et dépôt pendant l’analyse', async () => {
    let release = () => {}
    const holding: AxiosAdapter = (config) =>
      config.url === ANALYZE ? new Promise((resolve) => (release = () => resolve(adapter(config)))) : adapter(config)
    http.defaults.adapter = holding
    await open()
    drop(pdf('deck.pdf'))
    await until(shown('deck.pdf'))
    fireEvent.click(screen.getByRole('button', { name: /^Analyser/ }))
    await until(busy)
    expect(disabledControls()).toEqual(expect.arrayContaining(['Retirer deck.pdf']))
    expect(screen.getByRole('combobox', { name: /Rattacher à un projet/ })).toBeDisabled()
    drop(pdf('autre.pdf'))
    await pause(200)
    expect(text()).not.toContain('autre.pdf')
    release()
    await until(shown('Nouvelle analyse'))
  })

  it('9. affiche tailles et montants au format français', async () => {
    await open()
    drop(pdf('deck.pdf'), pdf('mini.pdf', 40 / 1024))
    await until(shown('mini.pdf'))
    expect(text()).toMatch(/\(1,2 Mo\).*\(40 Ko\)/)
  })
})
