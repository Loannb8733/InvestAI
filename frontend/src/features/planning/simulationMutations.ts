import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient, type Schema } from '@/shared/api/client'
import type {
  DCAResult,
  DcaParams,
  FIREProbResult,
  FireParams,
  MonteCarloData,
  MonteCarloParams,
  ProjectionParams,
  ProjectionResult,
  ScenarioPayload,
} from './types'

const MONTE_CARLO_TIMEOUT_MS = 120000

const failed = (description: string) => () => toast({ variant: 'destructive', title: 'Erreur', description })

function fireBody(p: FireParams): Schema<'FIREProbabilisticParameters'> {
  return {
    current_value: p.current_portfolio_value > 0 ? p.current_portfolio_value : undefined,
    monthly_contribution: p.monthly_contribution ?? undefined,
    annual_expenses: p.monthly_expenses * 12,
    withdrawal_rate: p.withdrawal_rate / 100,
    annual_return_mean: p.expected_annual_return !== null ? p.expected_annual_return / 100 : undefined,
    annual_volatility: p.annual_volatility !== null ? p.annual_volatility / 100 : undefined,
    inflation: p.inflation_rate / 100,
    index_contributions: p.index_contributions,
    years_horizon: p.years_horizon,
  }
}

function monteCarloQuery(p: MonteCarloParams) {
  return {
    horizon: p.horizon,
    ...(p.annual_withdrawal_rate ? { annual_withdrawal_rate: p.annual_withdrawal_rate } : {}),
    ...(p.ter_percentage ? { ter_percentage: p.ter_percentage } : {}),
    ...(p.monthly_withdrawal ? { monthly_withdrawal: p.monthly_withdrawal } : {}),
  }
}

export function useFireRun(onDone: (data: FIREProbResult) => void) {
  return useMutation({
    mutationFn: (p: FireParams) =>
      apiClient.post('/simulations/fire-probabilistic', { body: fireBody(p) }) as unknown as Promise<FIREProbResult>,
    onSuccess: (data) => {
      onDone(data)
      toast({ title: 'Simulation FIRE calculée' })
    },
    onError: failed('Impossible de calculer le FIRE.'),
  })
}

export function useProjectionRun(onDone: (data: ProjectionResult) => void) {
  return useMutation({
    mutationFn: (body: ProjectionParams) =>
      apiClient.post('/simulations/projection', { body }) as unknown as Promise<ProjectionResult>,
    onSuccess: (data) => {
      onDone(data)
      toast({ title: 'Projection calculée' })
    },
    onError: failed('Impossible de calculer la projection.'),
  })
}

export function useMonteCarloRun(onDone: (data: MonteCarloData, applied: MonteCarloParams) => void) {
  return useMutation({
    mutationFn: (p: MonteCarloParams) =>
      apiClient.get('/analytics/monte-carlo', { query: monteCarloQuery(p), timeout: MONTE_CARLO_TIMEOUT_MS }),
    onSuccess: (data, applied) => {
      onDone(data, applied)
      toast({ title: 'Simulation Monte Carlo calculée' })
    },
    onError: failed('Impossible de calculer le Monte Carlo.'),
  })
}

export function useDcaRun(onDone: (data: DCAResult) => void) {
  return useMutation({
    mutationFn: (body: DcaParams) =>
      apiClient.post('/simulations/dca', { body: body as Schema<'DCAParameters'> }) as unknown as Promise<DCAResult>,
    onSuccess: (data) => {
      onDone(data)
      toast({ title: 'Simulation DCA calculée' })
    },
    onError: failed('Impossible de simuler le DCA.'),
  })
}

export function useSaveScenario(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ScenarioPayload) => apiClient.post('/simulations', { body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.simulations.all })
      onDone()
      toast({ title: 'Scénario enregistré' })
    },
    onError: failed("Impossible d'enregistrer le scénario."),
  })
}

export function useDeleteScenario(onDone: (id: string) => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/simulations/{simulation_id}', { path: { simulation_id: id } }),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.simulations.all })
      onDone(id)
      toast({ title: 'Scénario supprimé' })
    },
    onError: failed('Impossible de supprimer le scénario.'),
  })
}
