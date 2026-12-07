import type {
  DCAResult,
  DcaParams,
  FIREProbResult,
  MonteCarloData,
  MonteCarloParams,
  ProjectionParams,
  ProjectionResult,
  ScenarioKind,
  ScenarioPayload,
  SimulationType,
} from './types'

export interface SimulationSnapshot {
  fireResult: FIREProbResult | null
  projectionParams: ProjectionParams
  projectionResult: ProjectionResult | null
  mcParams: MonteCarloParams
  mcApplied: MonteCarloParams | null
  mcResult: MonteCarloData | null
  dcaParams: DcaParams
  dcaResult: DCAResult | null
}

type Section = Record<string, unknown>

const BACKEND_TYPE_BY_KIND: Record<ScenarioKind, SimulationType> = {
  fire: 'fire',
  projection: 'projection',
  montecarlo: 'projection',
  dca: 'dca',
}

export const toPercent = (rate: number) => Math.round(rate * 10000) / 100
const share = (rate: number) => Math.round(rate * 1000) / 10

function fireSections(r: FIREProbResult): [Section, Section] {
  const a = r.assumptions
  return [
    {
      current_value: a.current_value,
      monthly_contribution: a.monthly_contribution,
      annual_expenses: a.annual_expenses,
      expected_annual_return: toPercent(a.annual_return_mean),
      annual_volatility: toPercent(a.annual_volatility),
      inflation_rate: toPercent(a.inflation),
      withdrawal_rate: toPercent(a.withdrawal_rate),
      index_contributions: a.index_contributions,
      years_horizon: a.years_horizon,
      n_paths: a.n_paths,
    },
    {
      prob_at_horizon: share(r.prob_at_horizon),
      fire_year_p10: r.fire_year_p10,
      fire_year_p50: r.fire_year_p50,
      fire_year_p90: r.fire_year_p90,
      fire_number_today: r.fire_number_today,
      survival_prob_30y: share(r.survival_prob_30y),
      final_value_p50: r.final_value_p50,
    },
  ]
}

function projectionSections(params: ProjectionParams, r: ProjectionResult): [Section, Section] {
  return [
    { ...params },
    {
      final_value: r.final_value,
      real_final_value: r.real_final_value,
      total_contributions: r.total_contributions,
      total_returns: r.total_returns,
    },
  ]
}

function monteCarloSections(params: MonteCarloParams, r: MonteCarloData): [Section, Section] {
  return [
    { ...params },
    {
      expected_return: r.expected_return,
      prob_positive: r.prob_positive,
      prob_loss_10: r.prob_loss_10,
      prob_ruin: r.prob_ruin,
      p5: r.percentiles.p5,
      p50: r.percentiles.p50,
      p95: r.percentiles.p95,
      simulations: r.simulations,
      horizon_days: r.horizon_days,
    },
  ]
}

function dcaSections(params: DcaParams, r: DCAResult): [Section, Section] {
  return [
    { ...params },
    {
      total_invested: r.total_invested,
      dca_p10: r.dca_p10,
      dca_p50: r.dca_p50,
      dca_p90: r.dca_p90,
      lumpsum_p10: r.lumpsum_p10,
      lumpsum_p50: r.lumpsum_p50,
      lumpsum_p90: r.lumpsum_p90,
      return_percent: r.return_percent,
      prob_dca_beats_ls: r.prob_dca_beats_ls,
      n_paths: r.n_paths,
    },
  ]
}

function sectionsFor(kind: ScenarioKind, s: SimulationSnapshot): [Section, Section] | null {
  if (kind === 'fire' && s.fireResult) return fireSections(s.fireResult)
  if (kind === 'projection' && s.projectionResult) return projectionSections(s.projectionParams, s.projectionResult)
  if (kind === 'montecarlo' && s.mcResult) return monteCarloSections(s.mcApplied ?? s.mcParams, s.mcResult)
  if (kind === 'dca' && s.dcaResult) return dcaSections(s.dcaParams, s.dcaResult)
  return null
}

export function buildScenarioPayload(kind: ScenarioKind, name: string, s: SimulationSnapshot): ScenarioPayload | null {
  const sections = sectionsFor(kind, s)
  if (!sections) return null
  const [inputs, results] = sections
  return {
    name,
    simulation_type: BACKEND_TYPE_BY_KIND[kind],
    parameters: { kind, inputs, results },
  }
}
