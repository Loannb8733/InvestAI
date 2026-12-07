import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import MasterDashboardPage from '@/pages/MasterDashboardPage'
import { http } from '@/shared/api/http'
import { CROWDFUNDING_EMPTY, METRICS_EMPTY, NOW, SECONDARY, homeRoutes } from '@/test/homeFixtures'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import METRICS from '@/test/home/metrics.json'
import { PROFILE, resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@/components/charts/PortfolioAreaChart', () => ({
  default: ({ data }: { data: unknown[] }) => <p>{`Courbe : ${data.length} points`}</p>,
}))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const DONE_KEY = 'investai-onboarding-done-u1'
const server = createFakeServer()
const { routes } = server
const failure = () => ({ status: 500, data: { detail: 'boom' } })
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const text = () => visibleText(document.body).join(' ')
const where = () => screen.queryByTestId('where')?.textContent ?? null

function Where() {
  const location = useLocation()
  return <p data-testid="where">{`${location.pathname}${location.search}`}</p>
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(150)
}

async function open(ready: () => boolean = () => text().includes('Courbe')) {
  renderWithQuery(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<MasterDashboardPage />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )
  await until(ready)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset({ ...homeRoutes(), 'GET /auth/me': ok(PROFILE) })
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
  localStorage.setItem(DONE_KEY, 'true')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Accueil — une information par échec', () => {
  it('signale le crowdfunding et les audits indisponibles sans notification', async () => {
    for (const route of SECONDARY) routes[route] = failure
    await open(() => text().includes('Poche crowdfunding indisponible'))
    expect(text()).toContain('Poche crowdfunding indisponible pour le moment : patrimoine affiché sans le crowdfunding.')
    expect(text()).toContain('Audits indisponibles pour le moment : signaux d’alerte non vérifiés.')
    expect(toasts).toEqual([])
  })

  it('signale un patrimoine indisponible sans notification', async () => {
    routes['GET /dashboard'] = failure
    await open(() => text().includes('Impossible de charger ton patrimoine'))
    expect(toasts).toEqual([])
  })

  it('garde la page quand une période échoue', async () => {
    await open()
    routes['GET /dashboard'] = failure
    fireEvent.click(screen.getByRole('button', { name: '90j' }))
    await until(() => text().includes('Actualisation impossible'))
    expect(text()).toContain('67 153,33 €')
    expect(toasts).toEqual([])
  })
})

describe('Accueil — chiffres', () => {
  it('écrit le récit en français', async () => {
    await open()
    expect(text()).toContain('Sur les 30 derniers jours, ta poche marchés a progressé de 3 681,60 € (5,76 %).')
  })

  it('compte le crowdfunding au capital restant dû', async () => {
    await open()
    expect(text()).toContain('dont crowdfunding 3 253,33 €')
    expect(text()).toContain('Total investi 50 893,33 €')
  })

  it('lit la variation des 24 heures sur la période', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: '24h' }))
    await until(() => text().includes('Sur les dernières 24 heures'))
    expect(text()).toContain('Sur les dernières 24 heures, ta poche marchés a progressé de 3 681,60 € (5,76 %).')
  })

  it('reprend le DCA du profil', async () => {
    await open(() => text().includes('250 €/mois'))
    expect(text()).toContain('Projeter tes dépôts de 250 €/mois')
  })
})

describe('Accueil — libellés', () => {
  it('décrit les alertes en clair', async () => {
    await open()
    expect(text()).toContain('BTC au-dessus de 80 000 €')
    expect(text()).toContain('ETH en dessous de 1 000 €')
  })

  it('parle français, au tutoiement, sans majuscules de titre', async () => {
    await open()
    for (const label of ['Signal d’alerte : Les Tilleuls', 'Résultat net', 'Allocation globale', 'Points d’attention', 'Performance du capital', 'Nouvel audit']) {
      expect(text()).toContain(label)
    }
    expect(screen.getByRole('button', { name: '1 an' })).toBeInTheDocument()
    for (const label of ['Red flag', 'P&L Net', 'vos dépôts']) expect(text()).not.toContain(label)
  })
})

describe('Accueil — démarrage', () => {
  it('invite un compte vide à ajouter un premier actif', async () => {
    routes['GET /dashboard'] = ok(METRICS_EMPTY)
    routes['GET /crowdfunding/dashboard'] = ok(CROWDFUNDING_EMPTY)
    routes['GET /crowdfunding/audits'] = ok([])
    await open(() => text().includes('Aucune donnée historique'))
    expect(text()).not.toContain('a progressé de 0,00 €')
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un actif' }))
    expect(where()).toBe('/portfolio')
  })

  it('ne prend pas pour vide un compte dont le crowdfunding échoue', async () => {
    routes['GET /dashboard'] = ok(METRICS_EMPTY)
    routes['GET /crowdfunding/dashboard'] = failure
    await open(() => text().includes('Poche crowdfunding indisponible'))
    expect(screen.queryByRole('button', { name: 'Ajouter un actif' })).toBeNull()
  })

  it('garde ses décimales à un seuil d’alerte', async () => {
    const alert = { id: 'a1', name: 'XRP haut', symbol: 'XRP', condition: 'price_above', threshold: 0.35 }
    routes['GET /dashboard'] = ok({ ...METRICS, active_alerts: [alert] })
    await open()
    expect(text()).toContain('XRP au-dessus de 0,35 €')
  })

  it('mène la simulation DCA à sa page', async () => {
    await open()
    fireEvent.click(screen.getByText('Simuler DCA'))
    expect(where()).toBe('/goals?tab=simulations')
  })

  it('ne montre pas le guide à qui a déjà des actifs', async () => {
    localStorage.removeItem(DONE_KEY)
    await open()
    await pause(1500)
    expect(screen.queryByText('Passer le guide')).toBeNull()
  })

  it('donne le bon PFU et laisse passer le guide sur l’accueil', async () => {
    localStorage.removeItem(DONE_KEY)
    routes['GET /dashboard'] = ok(METRICS_EMPTY)
    routes['GET /crowdfunding/dashboard'] = ok(CROWDFUNDING_EMPTY)
    await open(() => text().includes('Passer le guide'))
    const seen = [text()]
    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: /Suivant/ }))
      seen.push(text())
    }
    expect(seen.join(' ')).toContain('PFU 31,4 % (12,8 % IR + 18,6 % PS)')
    expect(seen.join(' ')).not.toContain('page Exchanges')
    fireEvent.click(screen.getByText('Passer le guide'))
    await pause(50)
    expect(where()).toBeNull()
    expect(screen.queryByText('Passer le guide')).toBeNull()
  })
})
