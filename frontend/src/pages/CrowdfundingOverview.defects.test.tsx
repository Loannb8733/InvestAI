import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import { FilDArianeProvider } from '@/components/layout/FilDArianeProvider'
import { useFilCourant } from '@/components/layout/fil-ariane'
import CrowdfundingMesProjectsPage from '@/pages/CrowdfundingMesProjectsPage'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, invalidated, openCrowdfunding, pause, selectedTab, shown, until } from '@/test/crowdfundingHarness'
import { holdRequests } from '@/test/reportsHarness'
import { DASHBOARD, NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import DASHBOARD_EMPTY from '@/test/crowdfunding/dashboardEmpty.json'
import { reduceMotion, renderWithQuery } from '@/test/render'

type BarProps = { data: Array<Record<string, string | number>>; indexBy: string; axisBottom?: { format?: (v: string) => string }; axisLeft?: { format?: (v: number) => string } }

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/pie', () => ({ ResponsivePie: () => <p>Camembert</p> }))
vi.mock('@nivo/bar', () => ({
  ResponsiveBar: ({ data, indexBy, axisBottom, axisLeft }: BarProps) => (
    <p>{`Barres (axe ${axisLeft?.format?.(1000)}) ${data.map((d) => axisBottom?.format?.(String(d[indexBy]))).join(' ; ')}`}</p>
  ),
}))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { routes } = server
const RETRY_LATER = 'Le serveur n’a pas répondu. Réessaie dans un instant.'
const loaded = () => shown('Cash-flows à venir')() && shown(/Prochains 3 mois/)()
const text = () => visibleText(document.body).join(' ')
const address = () => screen.getByText(/^Adresse :/).textContent
const open = (ready = loaded) => openCrowdfunding('/crowdfunding', ready)
const group = (name: string) => screen.getByRole('group', { name })
const projectsShown = () => selectedTab()[0] === 'Projets' && shown('Bureaux Part-Dieu')()

function Fil() {
  return <p>{`Fil : ${(useFilCourant() ?? []).map((etape) => etape.label).join(' › ')}`}</p>
}

function Where() {
  const location = useLocation()
  return <p>{`Adresse : ${location.pathname}${location.search}`}</p>
}

function Back() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)}>Retour</button>
}

async function openTabs(entry: string, ready: () => boolean) {
  renderWithQuery(
    <MemoryRouter initialEntries={['/', entry]} initialIndex={1}>
      <FilDArianeProvider>
        <Routes>
          <Route path="/" element={<p>Accueil</p>} />
          <Route path="/crowdfunding" element={<><CrowdfundingMesProjectsPage /><Fil /><Where /><Back /></>} />
        </Routes>
      </FilDArianeProvider>
    </MemoryRouter>,
  )
  await until(() => screen.queryAllByRole('tab').length === 3 && ready())
}

async function choose(name: string, ready: () => boolean) {
  fireEvent.mouseDown(screen.getByRole('tab', { name }))
  await until(ready)
}

async function back(ready: () => boolean) {
  fireEvent.click(screen.getByRole('button', { name: 'Retour' }))
  await until(ready)
}

async function syncAnswer() {
  toasts.length = 0
  invalidated.length = 0
  fireEvent.click(screen.getByRole('button', { name: 'Synchroniser le calendrier' }))
  await until(() => toasts.length > 0)
  await pause(200)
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

describe('Crowdfunding — adresse des onglets', () => {
  it('1. corrige un onglet inconnu vers la vue d’ensemble', async () => {
    await openTabs('/crowdfunding?tab=inconnu', loaded)
    expect(selectedTab()).toEqual(['Vue d\'ensemble'])
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1)
    expect(address()).toBe('Adresse : /crowdfunding')
    expect(screen.getByText(/^Fil :/).textContent).toBe('Fil : Crowdfunding › Vue d\'ensemble')
  })

  it('1. normalise un onglet mal cassé', async () => {
    await openTabs('/crowdfunding?tab=PERFORMANCE', shown(/^À réconcilier/))
    expect(selectedTab()).toEqual(['Performance'])
    expect(address()).toBe('Adresse : /crowdfunding?tab=performance')
  })

  it('2. garde les autres paramètres en changeant d’onglet', async () => {
    await openTabs('/crowdfunding?tab=performance&source=alerte', shown(/^À réconcilier/))
    await choose('Projets', projectsShown)
    expect(address()).toBe('Adresse : /crowdfunding?tab=projects&source=alerte')
    await choose('Vue d\'ensemble', loaded)
    expect(address()).toBe('Adresse : /crowdfunding?source=alerte')
  })

  it('3. revient à l’onglet précédent avec le retour arrière, sans doublon', async () => {
    await openTabs('/crowdfunding', loaded)
    await choose('Projets', projectsShown)
    await choose('Performance', shown(/^À réconcilier/))
    await back(projectsShown)
    expect(address()).toBe('Adresse : /crowdfunding?tab=projects')
    await back(loaded)
    expect(selectedTab()).toEqual(['Vue d\'ensemble'])
    expect(address()).toBe('Adresse : /crowdfunding')
  })
})

describe('Vue d’ensemble — structure et liens', () => {
  it('4. pointe les liens vers l’onglet Projets', async () => {
    const container = await open()
    const hrefs = [...container.querySelectorAll('a')].map((a) => `${a.textContent?.trim()} -> ${a.getAttribute('href')}`)
    expect(hrefs).toEqual(['Mes projets -> /crowdfunding?tab=projects', 'Voir tout -> /crowdfunding?tab=projects'])
  })

  it('4. pointe l’ajout de projet vers l’onglet Projets', async () => {
    routes['GET /crowdfunding/dashboard'] = ok(DASHBOARD_EMPTY)
    await open(shown('Aucun projet'))
    expect(screen.getByRole('link', { name: /Ajouter un projet/ })).toHaveAttribute('href', '/crowdfunding?tab=projects')
  })

  it('5. ne répète pas le titre de la page et garde les cartes de synthèse hors des titres', async () => {
    await open()
    const headings = screen.getAllByRole('heading').map((h) => `${h.tagName} ${h.textContent?.trim()}`)
    expect(headings.filter((h) => h.endsWith(' Crowdfunding'))).toEqual(['H1 Crowdfunding'])
    expect(headings.some((h) => /Exposé en défaut|Prochaine échéance/i.test(h))).toBe(false)
  })

  it('6. n’affiche l’état vide que sans aucun projet', async () => {
    routes['GET /crowdfunding/dashboard'] = ok({
      ...DASHBOARD_EMPTY,
      funding_count: 1,
      delayed_count: 1,
      defaulted_count: 1,
      total_invested: 2500,
      projects: DASHBOARD.projects.slice(2, 4),
    })
    await open(shown(/Total investi|Aucun projet/i))
    expect(text()).not.toContain('Aucun projet')
    expect(group('Total investi')).toHaveTextContent(/2 500,00 €/)
  })
})

describe('Vue d’ensemble — une information par échec', () => {
  it('7. signale le tableau de bord en échec une seule fois, puis réessaie', async () => {
    routes['GET /crowdfunding/dashboard'] = failure
    await open(shown('Réessayer'))
    await pause(300)
    expect(toasts).toEqual([])
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(text()).not.toMatch(/La requête a échoué|Vérifiez/)
    expect(text()).toMatch(/Réessaie/)
    routes['GET /crowdfunding/dashboard'] = ok(DASHBOARD)
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await until(loaded)
  })

  it('8. signale l’échéancier en échec sans le maquiller en échéancier vide', async () => {
    routes['GET /crowdfunding/cashflow-schedule'] = failure
    await open(shown(/Impossible de charger l’échéancier/))
    await pause(300)
    expect(toasts).toEqual([])
    expect(text()).not.toContain('Aucune échéance à venir')
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Impossible de charger l’échéancier')
    routes['GET /crowdfunding/cashflow-schedule'] = ok([])
    fireEvent.click(within(alert).getByRole('button', { name: 'Réessayer' }))
    await until(shown(/Aucune échéance à venir/))
  })

  it('9. confirme la synchronisation du calendrier', async () => {
    routes['POST /crowdfunding/sync-calendar'] = ok({ synced_events: 8 })
    await open()
    await syncAnswer()
    expect(toasts).toEqual([{ title: 'Calendrier synchronisé', description: '8 échéances mises à jour' }])
    expect(invalidated).toContain('calendar')
  })

  it('9. annonce une synchronisation en échec une seule fois, en français', async () => {
    routes['POST /crowdfunding/sync-calendar'] = failure
    await open()
    await syncAnswer()
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Synchronisation impossible', description: RETRY_LATER }])
    routes['POST /crowdfunding/sync-calendar'] = () => ({ status: 429, data: { detail: 'Rate limit exceeded: 5 per 1 minute' } })
    await syncAnswer()
    expect(toasts).toEqual([
      { variant: 'destructive', title: 'Synchronisation impossible', description: 'Trop de synchronisations, réessaie dans une minute.' },
    ])
  })

  it('10. nomme le bouton de synchronisation en français', async () => {
    await open()
    const release = holdRequests(server.adapter)
    fireEvent.click(screen.getByRole('button', { name: 'Synchroniser le calendrier' }))
    await until(shown('Synchronisation…'))
    release()
    await until(shown('Synchroniser le calendrier'))
  })
})

describe('Vue d’ensemble — cartes de synthèse', () => {
  it('11. signale un projet en défaut dans la prochaine échéance', async () => {
    await open()
    expect(group('Prochaine échéance')).toHaveTextContent('1 projet en défaut')
    expect(group('Prochaine échéance')).not.toHaveTextContent(/à jour/)
  })

  it('12. ne présente pas un montant brut comme net', async () => {
    routes['GET /crowdfunding/dashboard'] = ok({ ...DASHBOARD, total_interest_net: null })
    await open()
    expect(screen.queryByRole('group', { name: 'Intérêts nets encaissés' })).toBeNull()
    expect(group('Intérêts bruts encaissés')).toHaveTextContent('273,33 €')
  })

  it('13. écrit taux et montants à la française', async () => {
    await open()
    expect(text()).toMatch(/taux moyen pondéré : 9,0 %/)
    expect(text()).toMatch(/Lymo · 9 % · 36 mois/)
    expect(text()).toMatch(/axe 1 000 €/)
  })

  it('14. limite l’échéancier aux douze prochains mois calendaires', async () => {
    await open()
    const bars = screen.getByText(/^Barres/).textContent ?? ''
    expect(bars).toMatch(/juil\. 27/)
    expect(bars).not.toMatch(/oct\. 27|janv\. 28/)
  })

  it('15-16. tutoie, sans majuscules de titre ni « (s) »', async () => {
    await open()
    const full = text()
    routes['GET /crowdfunding/dashboard'] = ok(DASHBOARD_EMPTY)
    const all = `${full} ${visibleText(await openCrowdfunding('/crowdfunding', shown('Aucun projet'))).join(' ')}`
    for (const word of [/\bvos\b/i, /\bvotre\b/i, /Gérez/, /Commencez/, /Vérifiez/, /\(s\)/]) expect(all).not.toMatch(word)
    for (const title of ['Total Investi', 'Rendement Projeté', 'Total Reçu', 'Prochaine Échéance', 'Répartition par Plateforme', 'Statut des Projets', 'Projets Récents', 'Mes Projets']) {
      expect(all).not.toContain(title)
    }
    expect(full).toMatch(/sur 6 projets/)
    expect(full).toMatch(/sur 1 projet en défaut/)
  })

  it('17. annonce le chargement', async () => {
    const release = holdRequests(server.adapter)
    const container = await open(() => screen.queryAllByRole('tab').length === 3)
    await pause(200)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(screen.getByText('Chargement de la vue d’ensemble…')).toBeInTheDocument()
    release()
    await until(loaded)
  })

  it('18. affiche les montants dans la devise de l’utilisateur', async () => {
    resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: { ...SIGNED_IN_USER, preferredCurrency: 'USD' } })
    await open()
    expect(text()).not.toContain('€')
    expect(group('Total investi')).toHaveTextContent('$US')
  })
})
