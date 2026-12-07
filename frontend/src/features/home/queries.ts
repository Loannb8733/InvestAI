import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

export function useHomeMetrics(days: number, currency: string, polling: boolean) {
  return useQuery({
    queryKey: [...queryKeys.dashboard.metrics(days), currency],
    queryFn: () => apiClient.get('/dashboard', { query: { days } }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchInterval: polling ? 60_000 : false,
  })
}

export function useHomeCrowdfunding() {
  return useQuery({
    queryKey: queryKeys.crowdfunding.dashboard,
    queryFn: () => apiClient.get('/crowdfunding/dashboard'),
    staleTime: 60_000,
  })
}

export function useHomeAudits() {
  return useQuery({
    queryKey: queryKeys.crowdfunding.audits,
    queryFn: () => apiClient.get('/crowdfunding/audits'),
    staleTime: 120_000,
  })
}
