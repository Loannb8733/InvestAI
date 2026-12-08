import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, openPlanning, pause, shown, until } from '@/test/planningHarness'
import { NOW, SCENARIOS, simulationsRoutes } from '@/test/planningFixtures'
import { reduceMotion } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/line', () => ({
  ResponsiveLine: ({ data }: { data: Array<{ id: string; data: unknown[] }> }) => (
    <p>{`Courbe : ${data.map((s) => `${s.id} ${s.data.length} points`).join(', ')}`}</p>
  ),
}))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer({ recordTimeout: true })
const { calls, routes } = server
const loaded = () => shown(/Portefeuille actuel/)() && shown(SCENARIOS[0].name)()
const open = (ready = loaded) => openPlanning('/goals?tab=simulations', ready)
const text = () => visibleText(document.body).join(' ')
const RETRY = 'Le serveur n’a pas répondu. Réessaie dans un instant.'
const VOUS = /\b(vous|votre|vos|lancez|sauvegardez|sélectionnez|comparez|projetez|modifiez|envisagez|cliquez)\b/i
const JARGON = /Alpha|Lump Sum|lump sum|buy & hold|Cholesky|shrinkage|Dollar Cost Averaging/

const RUNS = [
  { tab: 'FIRE', button: /Simuler \(1 000 trajectoires\)/, route: 'POST /simulations/fire-probabilistic', title: 'FIRE non calculé' },
  { tab: 'Projection', button: /^Projeter$/, route: 'POST /simulations/projection', title: 'Projection non calculée' },
  { tab: 'Monte Carlo', button: /Simuler \(5 000 chemins\)/, route: 'GET /analytics/monte-carlo', title: 'Monte Carlo non calculé' },
  { tab: 'DCA', button: /Simuler \(500 trajectoires\)/, route: 'POST /simulations/dca', title: 'DCA non simulé' },
] as const

async function runTab(tab: string, button: RegExp) {
  fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(tab) }))
  await until(() => screen.queryByRole('button', { name: button }) !== null)
  toasts.length = 0
  fireEvent.click(screen.getByRole('button', { name: button }))
  await until(() => toasts.length > 0)
  await pause(200)
}

async function openSaveDialog() {
  fireEvent.click(screen.getByRole('button', { name: /Sauvegarder ce scénario/ }))
  return screen.findByRole('dialog')
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(simulationsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Simulations — une information par échec', () => {
  for (const { tab, button, route, title } of RUNS) {
    it(`un calcul ${tab} en échec donne un seul message clair`, async () => {
      routes[route] = failure
      await open()
      await runTab(tab, button)
      expect(toasts).toEqual([{ variant: 'destructive', title, description: RETRY }])
    })
  }

  it('un enregistrement refusé donne un seul message', async () => {
    routes['POST /simulations'] = failure
    await open()
    await runTab('FIRE', RUNS[0].button)
    const dialog = await openSaveDialog()
    fireEvent.change(within(dialog).getByLabelText('Nom du scénario'), { target: { value: 'Refusé' } })
    toasts.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: /^Enregistrer$/ }))
    await until(() => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Scénario non enregistré', description: RETRY }])
  })

  it('une suppression refusée donne un seul message', async () => {
    routes[`DELETE /simulations/${SCENARIOS[3].id}`] = failure
    await open()
    fireEvent.click(screen.getByRole('button', { name: `Supprimer « ${SCENARIOS[3].name} »` }))
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Scénario non supprimé', description: RETRY }])
  })

  it('des scénarios indisponibles sont signalés sur place, sans notification ni message technique', async () => {
    routes['GET /simulations'] = failure
    await open(shown('Impossible de charger les scénarios'))
    await pause(300)
    expect(toasts).toEqual([])
    expect(text()).toContain('Tes scénarios n’ont pas pu être chargés. Réessaie dans un instant.')
    expect(text()).not.toContain('Request failed')
  })
})

describe('Simulations — nombres en fr-FR', () => {
  it('formate les pourcentages du FIRE à la française', async () => {
    await open()
    await runTab('FIRE', RUNS[0].button)
    for (const value of ['87,3 %', '7,1 %', '4,0 %', '6,8 %', '16,4 %', '2,0 %']) expect(text()).toContain(value)
    expect(text()).not.toMatch(/\d\.\d/)
  })

  it('formate les résultats Monte Carlo et DCA à la française', async () => {
    await open()
    await runTab('Monte Carlo', RUNS[2].button)
    for (const value of ['5 000 simulations sur 365 jours', '+8,60 %', '62,3 %', '18,1 %', '0,4 %', '+8 %']) {
      expect(text()).toContain(value)
    }
    expect(text()).not.toMatch(/\d[.,]\d{3} simulations|\d\.\d/)
    await runTab('DCA', RUNS[3].button)
    expect(text()).toContain('+3,43 %')
    expect(text()).not.toMatch(/\d\.\d/)
  })

  it('annonce l’inflation suggérée à la française', async () => {
    await open()
    expect(text()).toContain('2,0 % (zone euro)')
  })
})

describe('Simulations — libellés', () => {
  it('écrit la probabilité cumulée en casse de phrase', async () => {
    await open()
    await runTab('FIRE', RUNS[0].button)
    expect(text()).toContain('Probabilité cumulée d’avoir atteint le nombre FIRE')
    expect(text()).not.toContain('CUMULÉE')
  })

  it('parle français plutôt que jargon', async () => {
    routes['GET /simulations'] = () => ({ status: 200, data: [SCENARIOS[3], { ...SCENARIOS[3], id: 'dca-2', name: 'DCA bis' }] })
    await open(() => shown(/Portefeuille actuel/)() && shown(SCENARIOS[3].name)())
    await runTab('Monte Carlo', RUNS[2].button)
    const monteCarlo = text()
    await runTab('DCA', RUNS[3].button)
    fireEvent.click(screen.getByRole('checkbox', { name: `Comparer « ${SCENARIOS[3].name} »` }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Comparer « DCA bis »' }))
    await until(shown('Comparaison de scénarios'))
    expect(monteCarlo).not.toMatch(JARGON)
    expect(text()).not.toMatch(JARGON)
    expect(text()).toContain('Investissement progressif (DCA)')
    expect(text()).toContain('Investissement en une fois')
  })

  it('tutoie l’utilisateur dans tout l’onglet', async () => {
    await open()
    const seen: string[] = []
    for (const { tab, button } of RUNS) {
      await runTab(tab, button)
      seen.push(text())
    }
    seen.push(visibleText(await openSaveDialog()).join(' '))
    for (const shownText of seen) expect(shownText).not.toMatch(VOUS)
  })

  it('tutoie aussi dans la liste vide', async () => {
    routes['GET /simulations'] = () => ({ status: 200, data: [] })
    await open(shown(/Aucun scénario enregistré/))
    expect(text()).toContain('Lance un calcul puis clique sur « Sauvegarder ce scénario ».')
    expect(text()).not.toMatch(VOUS)
  })

  it('libelle les montants dans la devise de l’utilisateur', async () => {
    resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: { ...SIGNED_IN_USER, preferredCurrency: 'USD' } })
    await open()
    fireEvent.mouseDown(screen.getByRole('tab', { name: /Monte Carlo/ }))
    await until(shown(/Retrait mensuel/))
    expect(text()).toContain('Retrait mensuel ($US/mois)')
    expect(text()).not.toContain('€')
  })

  it('mène au vrai backtest DCA', async () => {
    await open()
    fireEvent.mouseDown(screen.getByRole('tab', { name: /DCA/ }))
    await until(shown(/Backtest DCA/))
    const link = screen.getByRole('link', { name: /Backtest DCA/ })
    expect(link).toHaveAttribute('href', '/reports?tab=optimisations&section=backtest')
    expect(link).toHaveTextContent('Backtest DCA (Rapports › Optimisations)')
  })
})

describe('Simulations — garde-fou', () => {
  it('demande le Monte Carlo avec un délai de 120 s', async () => {
    await open()
    await runTab('Monte Carlo', RUNS[2].button)
    expect(calls.find((c) => c.url === '/analytics/monte-carlo')?.timeout).toBe(120000)
  })
})
