import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { AxiosAdapter } from 'axios'
import SimulationsPage from './SimulationsPage'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure } from '@/test/planningHarness'
import { simulationsRoutes } from '@/test/planningFixtures'
import { renderWithQuery } from '@/test/render'

vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn(), useToast: () => ({ toast: vi.fn() }) }))
vi.mock('@nivo/line', () => ({ ResponsiveLine: () => null }))
vi.mock('@/components/charts/nivo-theme', () => ({
  useNivoTheme: () => ({ color: () => '#000', palette: ['#000'], theme: {} }),
}))

const server = createFakeServer()
const { calls, routes } = server

function sent(url: string) {
  return calls.find((c) => c.url === url)
}

function body(url: string) {
  return sent(url)?.body as Record<string, unknown>
}

function resultatFire(surcharges: Record<string, unknown> = {}) {
  return {
    prob_by_year: [{ year: 1, prob: 0.1 }],
    prob_at_horizon: 0.42,
    fire_year_p10: null,
    fire_year_p50: 12,
    fire_year_p90: null,
    final_value_p10: 1,
    final_value_p50: 2,
    final_value_p90: 3,
    fire_number_today: 900000,
    survival_prob_30y: 0.9,
    median_path: [],
    n_paths: 500,
    currency: 'EUR',
    assumptions: {
      current_value: 50000,
      monthly_contribution: 500,
      annual_expenses: 36000,
      withdrawal_rate: 0.04,
      annual_return_mean: 0.07,
      annual_volatility: 0.15,
      inflation: 0.02,
      index_contributions: true,
      years_horizon: 30,
      n_paths: 500,
      defaults_from: null,
    },
    ...surcharges,
  }
}

function monteCarlo(percentiles: Record<string, number>) {
  return ok({ percentiles, expected_return: 8, prob_positive: 62, prob_loss_10: 18, prob_ruin: 0.4, simulations: 5000, horizon_days: 365 })
}

function afficher() {
  return renderWithQuery(
    <MemoryRouter>
      <SimulationsPage />
    </MemoryRouter>,
  )
}

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  http.defaults.adapter = server.adapter
  server.reset({
    ...simulationsRoutes(),
    'GET /dashboard': ok({ total_value: 50000 }),
    'GET /simulations': ok([]),
    'POST /simulations/fire-probabilistic': ok(resultatFire()),
  })
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('SimulationsPage — rendu', () => {
  it('rend les quatre onglets, FIRE ouvert par défaut', async () => {
    afficher()

    expect(await screen.findByRole('tab', { name: /FIRE/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Projection/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Monte Carlo/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /DCA/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /FIRE/i })).toHaveAttribute('aria-selected', 'true')
  })

  it('le titre reste un h2 : le h1 de la page appartient au layout (UX-02)', async () => {
    afficher()

    const titre = await screen.findByText('Simulations', { selector: 'h2' })
    expect(titre.tagName).toBe('H2')
  })

  it('affiche la valeur du portefeuille rapportée par le dashboard', async () => {
    afficher()

    expect(await screen.findByText(/Portefeuille actuel/)).toBeInTheDocument()
  })

  it("un échec du chargement des scénarios n'emporte pas la page", async () => {
    routes['GET /simulations'] = failure
    afficher()

    expect(await screen.findByRole('tab', { name: /FIRE/i })).toBeInTheDocument()
  })
})

describe('SimulationsPage — traduction des paramètres FIRE', () => {
  async function lancerFire() {
    afficher()
    await screen.findByText(/Portefeuille actuel/)
    fireEvent.click(screen.getByRole('button', { name: /Simuler \(1 000 trajectoires\)/i }))
    await waitFor(() => expect(sent('/simulations/fire-probabilistic')).toBeDefined())
    return body('/simulations/fire-probabilistic')
  }

  it('convertit les taux affichés en pourcentages vers des décimales', async () => {
    const envoye = await lancerFire()

    expect(envoye.withdrawal_rate).toBe(0.04)
    expect(envoye.inflation).toBe(0.02)
  })

  it('convertit les dépenses mensuelles en dépenses annuelles', async () => {
    const envoye = await lancerFire()

    expect(envoye.annual_expenses).toBe(36000)
    expect(envoye).not.toHaveProperty('monthly_expenses')
  })

  it('omet les champs laissés à null au lieu de les envoyer', async () => {
    const envoye = await lancerFire()

    expect(envoye).not.toHaveProperty('monthly_contribution')
    expect(envoye).not.toHaveProperty('annual_return_mean')
    expect(envoye).not.toHaveProperty('annual_volatility')
  })

  it('transmet la valeur du portefeuille pré-remplie depuis le dashboard', async () => {
    const envoye = await lancerFire()

    expect(envoye.current_value).toBe(50000)
  })

  it("omet la valeur du portefeuille si l'on calcule avant la réponse du dashboard", async () => {
    const pending: AxiosAdapter = (config) =>
      config.url === '/dashboard' ? new Promise(() => {}) : server.adapter(config)
    http.defaults.adapter = pending
    afficher()

    fireEvent.click(await screen.findByRole('button', { name: /Simuler \(1 000 trajectoires\)/i }))
    await waitFor(() => expect(sent('/simulations/fire-probabilistic')).toBeDefined())

    expect(body('/simulations/fire-probabilistic')).not.toHaveProperty('current_value')
  })

  it('réinjecte dans les champs les hypothèses réellement appliquées', async () => {
    afficher()
    await screen.findByText(/Portefeuille actuel/)
    fireEvent.click(screen.getByRole('button', { name: /Simuler \(1 000 trajectoires\)/i }))

    await waitFor(() => {
      expect(screen.getByLabelText(/Rendement annuel/i)).toHaveValue(7)
    })
  })

  it('signale les hypothèses que le backend a tirées du profil investisseur', async () => {
    routes['POST /simulations/fire-probabilistic'] = ok(
      resultatFire({
        assumptions: {
          ...resultatFire().assumptions,
          defaults_from: { annual_return_mean: 'profil investisseur' },
        },
      }),
    )
    afficher()

    fireEvent.click(await screen.findByRole('button', { name: /Simuler \(1 000 trajectoires\)/i }))

    expect(await screen.findByText(/Pré-rempli depuis ton profil investisseur/i)).toBeInTheDocument()
  })
})

describe('SimulationsPage — les trois autres onglets', () => {
  async function ouvrirOnglet(nom: RegExp) {
    afficher()
    await screen.findByText(/Portefeuille actuel/)
    fireEvent.mouseDown(screen.getByRole('tab', { name: nom }))
  }

  it('Projection envoie les taux en pourcentages, sans conversion', async () => {
    routes['POST /simulations/projection'] = ok({
      projections: [], final_value: 0, total_contributions: 0, total_returns: 0, real_final_value: 0,
    })
    await ouvrirOnglet(/Projection/i)

    fireEvent.click(screen.getByRole('button', { name: /^Projeter$/i }))
    await waitFor(() => expect(sent('/simulations/projection')).toBeDefined())

    const envoye = body('/simulations/projection')
    expect(envoye.expected_return).toBe(7)
    expect(envoye.inflation_rate).toBe(2)
  })

  it('DCA envoie lui aussi les taux en pourcentages', async () => {
    routes['POST /simulations/dca'] = ok({
      total_invested: 0, final_value: 0, average_cost: 0, total_units: 0, return_percent: 0,
      dca_p10: 0, dca_p50: 0, dca_p90: 0, lumpsum_p10: 0, lumpsum_p50: 0, lumpsum_p90: 0,
      prob_dca_beats_ls: 0, n_paths: 500, projections: [],
    })
    await ouvrirOnglet(/DCA/i)

    fireEvent.click(screen.getByRole('button', { name: /Simuler \(500 trajectoires\)/i }))
    await waitFor(() => expect(sent('/simulations/dca')).toBeDefined())

    const envoye = body('/simulations/dca')
    expect(envoye.expected_return).toBe(7)
    expect(envoye.expected_volatility).toBe(20)
  })

  it('affiche les percentiles à l’unité, jamais au dixième', async () => {
    routes['GET /analytics/monte-carlo'] = monteCarlo({ p5: -32.4, p25: -3.7, p50: 8.2, p75: 19.6, p95: 34.1 })
    await ouvrirOnglet(/Monte Carlo/i)

    fireEvent.click(screen.getByRole('button', { name: /Simuler \(5 000 chemins\)/i }))
    await waitFor(() => expect(sent('/analytics/monte-carlo')).toBeDefined())

    expect(await screen.findByText('-32 %')).toBeInTheDocument()
    expect(screen.getByText('+34 %')).toBeInTheDocument()
    expect(screen.queryByText(/32[.,]4/)).not.toBeInTheDocument()
  })

  it('Monte Carlo omet les paramètres nuls de sa requête', async () => {
    routes['GET /analytics/monte-carlo'] = monteCarlo({ p5: -12, p25: -3, p50: 8, p75: 19, p95: 34 })
    await ouvrirOnglet(/Monte Carlo/i)

    fireEvent.click(screen.getByRole('button', { name: /Simuler \(5 000 chemins\)/i }))
    await waitFor(() => expect(sent('/analytics/monte-carlo')).toBeDefined())

    expect(sent('/analytics/monte-carlo')?.params).toEqual({ horizon: 365, ter_percentage: 0.25 })
  })
})

describe('SimulationsPage — sauvegarde de scénario', () => {
  it('enregistre les hypothèses appliquées, taux reconvertis en pourcentages', async () => {
    afficher()
    await screen.findByText(/Portefeuille actuel/)

    fireEvent.click(screen.getByRole('button', { name: /Simuler \(1 000 trajectoires\)/i }))
    await waitFor(() => expect(sent('/simulations/fire-probabilistic')).toBeDefined())

    fireEvent.click(await screen.findByRole('button', { name: /Sauvegarder ce scénario/i }))
    fireEvent.change(await screen.findByLabelText(/Nom du scénario/i), {
      target: { value: 'Retraite à 45 ans' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^Enregistrer$/i }))

    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.url === '/simulations')).toBe(true))
    const saved = calls.find((c) => c.method === 'POST' && c.url === '/simulations')?.body as {
      parameters: { inputs: Record<string, unknown> }
    }
    const { inputs } = saved.parameters

    expect(inputs.expected_annual_return).toBe(7)
    expect(inputs.withdrawal_rate).toBe(4)
    expect(inputs.annual_volatility).toBe(15)
  })

  it("refuse d'enregistrer un scénario sans nom", async () => {
    afficher()
    await screen.findByText(/Portefeuille actuel/)

    fireEvent.click(screen.getByRole('button', { name: /Simuler \(1 000 trajectoires\)/i }))
    await waitFor(() => expect(sent('/simulations/fire-probabilistic')).toBeDefined())
    fireEvent.click(await screen.findByRole('button', { name: /Sauvegarder ce scénario/i }))

    expect(await screen.findByRole('button', { name: /^Enregistrer$/i })).toBeDisabled()
  })
})
