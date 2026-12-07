import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

const ANALYTICS_TIMEOUT = 120_000
const QUIET = { meta: { suppressGlobalError: true } }
const SILENT = { silent: true }

export function useDashboardMetrics(days: number, currency: string, polling: boolean) {
  return useQuery({
    ...QUIET,
    queryKey: [...queryKeys.dashboard.metrics(days), currency],
    queryFn: () => apiClient.get('/dashboard', { query: { days }, ...SILENT }),
    refetchInterval: polling ? 60_000 : false,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}

export function useCrowdfundingSummary() {
  return useQuery({
    ...QUIET,
    queryKey: queryKeys.crowdfunding.dashboard,
    queryFn: () => apiClient.get('/crowdfunding/dashboard', SILENT),
    staleTime: 60_000,
  })
}

export function useBenchmarks(days: number, currency: string, enabled: boolean) {
  return useQuery({
    ...QUIET,
    queryKey: [...queryKeys.dashboard.benchmarks(days), currency],
    queryFn: () => apiClient.get('/dashboard/benchmarks', { query: { days }, ...SILENT }),
    enabled,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}

export function useMunitions() {
  return useQuery({
    ...QUIET,
    queryKey: queryKeys.dashboard.munitions,
    queryFn: () => apiClient.get('/dashboard/munitions', { query: { monthly_dca: 300, profile: 'moderate' }, ...SILENT }),
    staleTime: 60_000,
    retry: 1,
  })
}

export function useSmartSummary() {
  return useQuery({
    ...QUIET,
    queryKey: queryKeys.smartInsights.summary(30),
    queryFn: () => apiClient.get('/smart-insights/summary', { query: { days: 30 }, timeout: ANALYTICS_TIMEOUT, ...SILENT }),
    staleTime: 120_000,
    refetchInterval: 300_000,
  })
}

export function useTaxSummary(year: number) {
  return useQuery({
    ...QUIET,
    queryKey: queryKeys.reports.taxSummary(year),
    queryFn: () => apiClient.get('/reports/tax/{year}/summary', { path: { year }, ...SILENT }),
    staleTime: 10 * 60_000,
  })
}

export function useAllocationDrift() {
  return useQuery({
    ...QUIET,
    queryKey: queryKeys.reports.rebalancingDrift,
    queryFn: () => apiClient.get('/reports/rebalancing/drift', SILENT),
    staleTime: 5 * 60_000,
  })
}

export function usePlatformDistribution() {
  return useQuery({
    ...QUIET,
    queryKey: queryKeys.platforms.distribution,
    queryFn: () => apiClient.get('/analytics/distribution/platforms', SILENT),
    staleTime: 60_000,
  })
}
