import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

export function useAlerts() {
  return useQuery({
    queryKey: queryKeys.alerts.list(),
    queryFn: () => apiClient.get('/alerts', { query: { active_only: false } }),
  })
}

export function useAlertConditions() {
  return useQuery({
    queryKey: queryKeys.alerts.conditions,
    queryFn: () => apiClient.get('/alerts/conditions'),
    staleTime: 10 * 60_000,
  })
}

export function useAlertSummary() {
  return useQuery({
    queryKey: queryKeys.alerts.summary,
    queryFn: () => apiClient.get('/alerts/summary'),
  })
}
