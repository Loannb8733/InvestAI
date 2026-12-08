import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient, type Schema } from '@/shared/api/client'
import { clientErrorMessage, validationMessage } from '@/shared/api/errors'
import { failed, SILENT } from '@/shared/api/notify'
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
      apiClient.post('/simulations/fire-probabilistic', { body: fireBody(p), ...SILENT }) as unknown as Promise<FIREProbResult>,
    onSuccess: (data) => {
      onDone(data)
      toast({ title: 'Simulation FIRE calculée' })
    },
    onError: failed('FIRE non calculé', validationMessage),
  })
}

export function useProjectionRun(onDone: (data: ProjectionResult) => void) {
  return useMutation({
    mutationFn: (body: ProjectionParams) =>
      apiClient.post('/simulations/projection', { body, ...SILENT }) as unknown as Promise<ProjectionResult>,
    onSuccess: (data) => {
      onDone(data)
      toast({ title: 'Projection calculée' })
    },
    onError: failed('Projection non calculée', validationMessage),
  })
}

export function useMonteCarloRun(onDone: (data: MonteCarloData, applied: MonteCarloParams) => void) {
  return useMutation({
    mutationFn: (p: MonteCarloParams) =>
      apiClient.get('/analytics/monte-carlo', { query: monteCarloQuery(p), timeout: MONTE_CARLO_TIMEOUT_MS, ...SILENT }),
    onSuccess: (data, applied) => {
      onDone(data, applied)
      toast({ title: 'Simulation Monte Carlo calculée' })
    },
    onError: failed('Monte Carlo non calculé', validationMessage),
  })
}

export function useDcaRun(onDone: (data: DCAResult) => void) {
  return useMutation({
    mutationFn: (body: DcaParams) =>
      apiClient.post('/simulations/dca', { body: body as Schema<'DCAParameters'>, ...SILENT }) as unknown as Promise<DCAResult>,
    onSuccess: (data) => {
      onDone(data)
      toast({ title: 'Simulation DCA calculée' })
    },
    onError: failed('DCA non simulé', validationMessage),
  })
}

export function useSaveScenario(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ScenarioPayload) => apiClient.post('/simulations', { body, ...SILENT }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.simulations.all })
      onDone()
      toast({ title: 'Scénario enregistré' })
    },
    onError: failed('Scénario non enregistré', validationMessage),
  })
}

export function useDeleteScenario(onDone: (id: string) => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete('/simulations/{simulation_id}', { path: { simulation_id: id }, ...SILENT }),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.simulations.all })
      onDone(id)
      toast({ title: 'Scénario supprimé' })
    },
    onError: failed('Scénario non supprimé', clientErrorMessage),
  })
}
