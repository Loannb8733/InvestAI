import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

const QUIET = { meta: { suppressGlobalError: true } }
const SILENT = { silent: true }

export function useAlerts() {
  return useQuery({
    queryKey: queryKeys.alerts.list(),
    queryFn: () => apiClient.get('/alerts', { query: { active_only: false }, ...SILENT }),
    ...QUIET,
  })
}

export function useAlertConditions() {
  return useQuery({
    queryKey: queryKeys.alerts.conditions,
    queryFn: () => apiClient.get('/alerts/conditions', SILENT),
    staleTime: 10 * 60_000,
    ...QUIET,
  })
}

export function useAlertSummary() {
  return useQuery({
    queryKey: queryKeys.alerts.summary,
    queryFn: () => apiClient.get('/alerts/summary', SILENT),
    ...QUIET,
  })
}
