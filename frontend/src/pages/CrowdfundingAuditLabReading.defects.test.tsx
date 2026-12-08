import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, openCrowdfunding, shown, until } from '@/test/crowdfundingHarness'
import { AUDITS, DASHBOARD, NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import ANALYZE_LLM from '@/test/crowdfunding/analyzeLlm.json'
import { drop, pdf } from '@/test/crowdfunding/auditLab'
import { reduceMotion } from '@/test/render'

vi.mock('@nivo/radar', () => import('@/test/crowdfunding/auditRadar'))

const server = createFakeServer()
const { routes } = server
const text = () => visibleText(document.body).join(' ')
const LINKED = { ...ANALYZE_LLM, id: 'linked', project_id: DASHBOARD.projects[0].id, diversification_impact: 'degrade', correlation_score: 0.72 }
const SPARSE = { ...AUDITS[0], id: 'sparse', project_name: null, file_names: ['fici.pdf'], verdict: 'VERDICT_INCONNU', investment_simulation: null }
const STATIC = /Analyse statique \(sans IA\)/
const TILLEULS = /Les Tilleuls/

async function read(row: RegExp) {
  await openCrowdfunding('/crowdfunding/audit-lab', shown(/Historique des audits/))
  fireEvent.click(screen.getByRole('button', { name: /Historique des audits/ }))
  fireEvent.click(screen.getByRole('button', { name: row }))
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
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Audit Lab — défauts de lecture', () => {
  it('9. formate pourcentages et montants en fr-FR', async () => {
    await read(STATIC)
    expect(text()).toMatch(/TRI 9,5\s%/)
    expect(text()).toMatch(/Marge 12\s%/)
    expect(text()).toMatch(/11,64\s%/)
    expect(text()).toMatch(/Collecte 800\s000\s€/)
  })

  it('10. ne fige pas le prélèvement forfaitaire à 30 %', async () => {
    await read(STATIC)
    expect(text()).toContain('Prélèvement forfaitaire unique')
    expect(text()).not.toMatch(/flat tax|30\s?%/i)
  })

  it('11. ne simule pas d’investissement quand le verdict est de ne pas investir', async () => {
    await read(TILLEULS)
    expect(text()).toContain('Aucun montant suggéré : le verdict est de ne pas investir.')
    expect(text()).not.toContain('Simulation d’investissement')
  })

  it('12. signale les sous-scores absents comme non notés', async () => {
    await read(TILLEULS)
    expect(text()).toContain('Opérateur : non noté')
    expect(text()).not.toMatch(/Opérateur 0/)
  })

  it('13. lit les axes de concentration envoyés par le backend', async () => {
    await read(TILLEULS)
    expect(text()).not.toContain('NaN')
    expect(text()).toContain('0% de projets dans la même zone')
  })

  it('14. n’invente pas de réduction chiffrée de l’allocation', async () => {
    await read(TILLEULS)
    expect(text()).not.toMatch(/réduite de 5\s?%/)
  })

  it('15. ne déguise pas un verdict inconnu et ne double pas le badge', async () => {
    await read(/Projet sans nom/)
    expect(text()).toContain('Verdict non reconnu')
    expect(text()).not.toContain('Vigilance')
    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle analyse' }))
    fireEvent.click(await screen.findByRole('button', { name: STATIC }))
    await until(shown('Nouvelle analyse'))
    expect(screen.getAllByText('Vigilance')).toHaveLength(1)
  })

  it('16. indique fichiers, date et provenance', async () => {
    await openCrowdfunding('/crowdfunding/audit-lab', shown(/Historique des audits/))
    fireEvent.click(screen.getByRole('button', { name: /Historique des audits/ }))
    expect(text()).toContain('analyse IA (Groq)')
    expect(text()).toContain('fici.pdf')
    expect(text()).not.toContain('Projet analysé')
    fireEvent.click(screen.getByRole('button', { name: STATIC }))
    await until(shown('Nouvelle analyse'))
    expect(text()).toContain('Analysé le 1 octobre 2026 — deck.pdf')
  })

  it('17. garde le rattachement visible sans le portefeuille', async () => {
    routes['GET /crowdfunding/dashboard'] = failure
    await read(TILLEULS)
    expect(text()).toContain('Rattaché à un projet de ton portefeuille')
  })

  it('18. nomme et annonce les éléments interactifs', async () => {
    await openCrowdfunding('/crowdfunding/audit-lab', shown(/Historique des audits/))
    const toggle = screen.getByRole('button', { name: /Historique des audits/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    drop(pdf('deck.pdf'))
    await until(shown('deck.pdf'))
    expect(screen.getByRole('button', { name: 'Retirer deck.pdf' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /Rattacher à un projet/ })).toBeInTheDocument()
    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('button', { name: TILLEULS }))
    await until(shown('Nouvelle analyse'))
    expect(text()).toContain('Localisation : non noté')
  })

  it('19. tutoie, parle français et évite les majuscules de titre', async () => {
    await read(TILLEULS)
    const reading = text()
    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle analyse' }))
    await until(shown(/Glisse tes PDF/))
    expect(reading).not.toMatch(/Red Flags|\.\.\.|Score de Robustesse|Points Forts|Points de Vigilance|Verdict & Allocation|vs Portefeuille/)
    expect(text()).not.toMatch(/Analysez|Glissez|PDFs|veuillez|votre|uploadez|DECK|FICI|\.\.\.|par IA/)
  })
})
