import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

const ANALYTICS_TIMEOUT = 120_000

export function useDashboardMetrics(days: number, currency: string, polling: boolean) {
  return useQuery({
    queryKey: [...queryKeys.dashboard.metrics(days), currency],
    queryFn: () => apiClient.get('/dashboard', { query: { days } }),
    refetchInterval: polling ? 60_000 : false,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}

export function useCrowdfundingSummary() {
  return useQuery({
    queryKey: queryKeys.crowdfunding.dashboard,
    queryFn: () => apiClient.get('/crowdfunding/dashboard'),
    staleTime: 60_000,
  })
}

export function useBenchmarks(days: number, currency: string, enabled: boolean) {
  return useQuery({
    queryKey: [...queryKeys.dashboard.benchmarks(days), currency],
    queryFn: () => apiClient.get('/dashboard/benchmarks', { query: { days } }),
    enabled,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}

export function useMunitions() {
  return useQuery({
    queryKey: queryKeys.dashboard.munitions,
    queryFn: () => apiClient.get('/dashboard/munitions', { query: { monthly_dca: 300, profile: 'moderate' } }),
    staleTime: 60_000,
    retry: 1,
  })
}

export function useSmartSummary() {
  return useQuery({
    queryKey: queryKeys.smartInsights.summary(30),
    queryFn: () => apiClient.get('/smart-insights/summary', { query: { days: 30 }, timeout: ANALYTICS_TIMEOUT }),
    staleTime: 120_000,
    refetchInterval: 300_000,
  })
}

export function useTaxSummary(year: number) {
  return useQuery({
    queryKey: queryKeys.reports.taxSummary(year),
    queryFn: () => apiClient.get('/reports/tax/{year}/summary', { path: { year } }),
    staleTime: 10 * 60_000,
    meta: { suppressGlobalError: true },
  })
}

export function useAllocationDrift() {
  return useQuery({
    queryKey: queryKeys.reports.rebalancingDrift,
    queryFn: () => apiClient.get('/reports/rebalancing/drift'),
    staleTime: 5 * 60_000,
    meta: { suppressGlobalError: true },
  })
}

export function usePlatformDistribution() {
  return useQuery({
    queryKey: queryKeys.platforms.distribution,
    queryFn: () => apiClient.get('/analytics/distribution/platforms'),
    staleTime: 60_000,
  })
}
