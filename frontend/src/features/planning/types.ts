import type { Schema } from '@/shared/api/client'

export type Goal = Schema<'GoalResponse'>
export type GoalProjection = Schema<'GoalProjectionResponse'>
export type GoalCreate = Schema<'GoalCreate'>
export type MonteCarloData = Schema<'MonteCarloResponse'>
export type SimulationType = Schema<'SimulationType'>

export type GoalKind = Lowercase<Schema<'GoalType'>>
export type GoalPriority = Lowercase<Schema<'GoalPriority'>>
export type GoalStrategy = Lowercase<Schema<'GoalStrategy'>>

export interface GoalDraft {
  name: string
  goal_type: GoalKind
  target_amount: number
  currency: string
  deadline_date?: string
  priority: GoalPriority
  strategy_type: GoalStrategy
  color: string
}

interface FIREAssumptions {
  current_value: number
  monthly_contribution: number
  annual_expenses: number
  withdrawal_rate: number
  annual_return_mean: number
  annual_volatility: number
  inflation: number
  index_contributions: boolean
  years_horizon: number
  n_paths: number
  defaults_from: Record<string, string> | null
}

export interface FIREProbResult {
  prob_by_year: Array<{ year: number; prob: number }>
  prob_at_horizon: number
  fire_year_p10: number | null
  fire_year_p50: number | null
  fire_year_p90: number | null
  final_value_p10: number
  final_value_p50: number
  final_value_p90: number
  fire_number_today: number
  survival_prob_30y: number
  median_path: Array<{ year: number; portfolio_value: number; fire_number: number }>
  n_paths: number
  currency: string
  assumptions: FIREAssumptions
}

export interface ProjectionResult {
  projections: Array<{
    year: number
    nominal_value: number
    real_value: number
    contributions: number
    returns: number
  }>
  final_value: number
  total_contributions: number
  total_returns: number
  real_final_value: number
}

export interface DCAResult {
  total_invested: number
  final_value: number
  average_cost: number
  total_units: number
  return_percent: number
  dca_p10: number
  dca_p50: number
  dca_p90: number
  lumpsum_p10: number
  lumpsum_p50: number
  lumpsum_p90: number
  prob_dca_beats_ls: number
  n_paths: number
  projections: Array<{
    period: number
    price: number
    amount_invested: number
    units_bought: number
    total_units: number
    total_invested: number
    current_value: number
    current_value_p10: number
    current_value_p90: number
    lump_sum_value: number
  }>
}

export interface FireParams {
  current_portfolio_value: number
  monthly_contribution: number | null
  monthly_expenses: number
  expected_annual_return: number | null
  annual_volatility: number | null
  inflation_rate: number
  withdrawal_rate: number
  index_contributions: boolean
  years_horizon: number
}

export interface ProjectionParams {
  years: number
  expected_return: number
  expense_ratio: number
  monthly_contribution: number
  inflation_rate: number
}

export interface MonteCarloParams {
  horizon: number
  annual_withdrawal_rate: number
  ter_percentage: number
  monthly_withdrawal: number
}

export interface DcaParams {
  total_amount: number
  frequency: string
  duration_months: number
  expected_volatility: number
  expected_return: number
}

export type ScenarioKind = 'fire' | 'projection' | 'montecarlo' | 'dca'

export interface SavedScenario {
  id: string
  name: string
  description: string | null
  simulation_type: string
  parameters: {
    kind?: string
    inputs?: Record<string, unknown>
    results?: Record<string, unknown>
  }
  results: Record<string, unknown> | null
  created_at: string
}

export interface ScenarioPayload {
  name: string
  simulation_type: SimulationType
  parameters: { kind: ScenarioKind; inputs: Record<string, unknown>; results: Record<string, unknown> }
}

export interface Runner<P> {
  mutate: (params: P) => void
  isPending: boolean
}
