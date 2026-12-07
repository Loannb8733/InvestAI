import { useEffect, useRef, useState } from 'react'
import { toPercent, type SimulationSnapshot } from './scenarioPayload'
import { useDcaRun, useFireRun, useMonteCarloRun, useProjectionRun } from './simulationMutations'
import type {
  DCAResult,
  DcaParams,
  FIREProbResult,
  FireParams,
  MonteCarloData,
  MonteCarloParams,
  ProjectionParams,
  ProjectionResult,
} from './types'

const roundCents = (value: number) => Math.round(value * 100) / 100

function useFireState(livePortfolioValue: number, suggestedInflation: number) {
  const [params, setParams] = useState<FireParams>({
    current_portfolio_value: 0,
    monthly_contribution: null,
    monthly_expenses: 3000,
    expected_annual_return: null,
    annual_volatility: null,
    inflation_rate: suggestedInflation,
    withdrawal_rate: 4,
    index_contributions: true,
    years_horizon: 30,
  })
  const [result, setResult] = useState<FIREProbResult | null>(null)
  const prefillDone = useRef(false)

  useEffect(() => {
    if (!prefillDone.current && livePortfolioValue > 0) {
      prefillDone.current = true
      setParams((prev) =>
        prev.current_portfolio_value === 0 ? { ...prev, current_portfolio_value: roundCents(livePortfolioValue) } : prev,
      )
    }
  }, [livePortfolioValue])

  const mutation = useFireRun((data) => {
    setResult(data)
    const a = data.assumptions
    setParams((prev) => ({
      ...prev,
      current_portfolio_value: a.current_value,
      monthly_contribution: a.monthly_contribution,
      expected_annual_return: toPercent(a.annual_return_mean),
      annual_volatility: toPercent(a.annual_volatility),
    }))
  })
  return { params, setParams, result, mutation }
}

export function useSimulationRuns(livePortfolioValue: number, suggestedInflation: number) {
  const fire = useFireState(livePortfolioValue, suggestedInflation)

  const [projectionParams, setProjectionParams] = useState<ProjectionParams>({
    years: 10,
    expected_return: 7,
    expense_ratio: 0.25,
    monthly_contribution: 500,
    inflation_rate: suggestedInflation,
  })
  const [projectionResult, setProjectionResult] = useState<ProjectionResult | null>(null)

  const [mcParams, setMcParams] = useState<MonteCarloParams>({
    horizon: 365,
    annual_withdrawal_rate: 0,
    ter_percentage: 0.25,
    monthly_withdrawal: 0,
  })
  const [mcResult, setMcResult] = useState<MonteCarloData | null>(null)
  const [mcApplied, setMcApplied] = useState<MonteCarloParams | null>(null)

  const [dcaParams, setDcaParams] = useState<DcaParams>({
    total_amount: 10000,
    frequency: 'monthly',
    duration_months: 12,
    expected_volatility: 20,
    expected_return: 7,
  })
  const [dcaResult, setDcaResult] = useState<DCAResult | null>(null)

  const projectionMutation = useProjectionRun(setProjectionResult)
  const mcMutation = useMonteCarloRun((data, applied) => {
    setMcResult(data)
    setMcApplied(applied)
  })
  const dcaMutation = useDcaRun(setDcaResult)

  const snapshot: SimulationSnapshot = {
    fireResult: fire.result,
    projectionParams,
    projectionResult,
    mcParams,
    mcApplied,
    mcResult,
    dcaParams,
    dcaResult,
  }

  return {
    fire,
    projection: { params: projectionParams, setParams: setProjectionParams, result: projectionResult, mutation: projectionMutation },
    monteCarlo: { params: mcParams, setParams: setMcParams, result: mcResult, applied: mcApplied, mutation: mcMutation },
    dca: { params: dcaParams, setParams: setDcaParams, result: dcaResult, mutation: dcaMutation },
    snapshot,
  }
}
