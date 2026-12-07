import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

const QUIET = { meta: { suppressGlobalError: true } }
const SILENT = { silent: true }

export function useHomeMetrics(days: number, currency: string, polling: boolean) {
  return useQuery({
    ...QUIET,
    queryKey: [...queryKeys.dashboard.metrics(days), currency],
    queryFn: () => apiClient.get('/dashboard', { query: { days }, ...SILENT }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchInterval: polling ? 60_000 : false,
  })
}

export function useHomeCrowdfunding() {
  return useQuery({
    ...QUIET,
    queryKey: queryKeys.crowdfunding.dashboard,
    queryFn: () => apiClient.get('/crowdfunding/dashboard', SILENT),
    staleTime: 60_000,
  })
}

export function useHomeAudits() {
  return useQuery({
    ...QUIET,
    queryKey: queryKeys.crowdfunding.audits,
    queryFn: () => apiClient.get('/crowdfunding/audits', SILENT),
    staleTime: 120_000,
  })
}
