import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient, type Schema } from '@/shared/api/client'
import { SILENT } from '@/shared/api/notify'
import type { DcaBacktest, FeesAnalysis, PassiveIncome, TaxLossHarvesting, TaxSummaryWithRates } from './types'

const INSIGHTS_TIMEOUT = 120000
const FIVE_MINUTES = 5 * 60 * 1000
const QUIET = { meta: { suppressGlobalError: true } }

export function useAvailableYears() {
  return useQuery({
    queryKey: queryKeys.reports.availableYears,
    queryFn: () => apiClient.get('/reports/available-years', SILENT) as Promise<{ years?: number[] }>,
    staleTime: 10 * 60_000,
    ...QUIET,
  })
}

export function useTaxSummary(year: number) {
  return useQuery<TaxSummaryWithRates>({
    queryKey: queryKeys.reports.taxSummary(year),
    queryFn: () => apiClient.get('/reports/tax/{year}/summary', { path: { year }, ...SILENT }),
    staleTime: 10 * 60_000,
    ...QUIET,
  })
}

export function useRebalancingTargets() {
  return useQuery({
    queryKey: queryKeys.reports.rebalancingTargets,
    queryFn: () =>
      apiClient.get('/reports/rebalancing/targets', SILENT) as Promise<{ targets: Record<string, number> | null }>,
    staleTime: 5 * 60_000,
    ...QUIET,
  })
}

export function useFees() {
  return useQuery({
    queryKey: queryKeys.insights.fees,
    queryFn: () => apiClient.get('/insights/fees', { timeout: INSIGHTS_TIMEOUT, ...SILENT }) as unknown as Promise<FeesAnalysis>,
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export function usePortfolioMetrics() {
  return useQuery<{ total_value: number }>({
    queryKey: queryKeys.dashboard.metrics(30),
    queryFn: () => apiClient.get('/dashboard', { query: { days: 30 }, ...SILENT }),
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export function useTaxLossHarvesting() {
  return useQuery({
    queryKey: queryKeys.insights.taxLossHarvesting,
    queryFn: () =>
      apiClient.get('/insights/tax-loss-harvesting', { timeout: INSIGHTS_TIMEOUT, ...SILENT }) as unknown as Promise<TaxLossHarvesting>,
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export function usePassiveIncome() {
  return useQuery({
    queryKey: queryKeys.insights.passiveIncome,
    queryFn: () => apiClient.get('/insights/passive-income', { timeout: INSIGHTS_TIMEOUT, ...SILENT }) as unknown as Promise<PassiveIncome>,
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export type DcaAssetType = Schema<'AssetType'>

export function useDcaBacktest(symbol: string, assetType: DcaAssetType, amount: number, startYear: number, started: boolean) {
  return useQuery({
    queryKey: queryKeys.insights.dcaBacktest(symbol, assetType, amount, startYear),
    queryFn: () =>
      apiClient.get('/insights/backtest-dca', {
        query: { symbol, asset_type: assetType, monthly_amount: amount, start_year: startYear, start_month: 1 },
        timeout: INSIGHTS_TIMEOUT,
        ...SILENT,
      }) as unknown as Promise<DcaBacktest>,
    enabled: started,
    staleTime: 10 * 60 * 1000,
    retry: false,
    ...QUIET,
  })
}
