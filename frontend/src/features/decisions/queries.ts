import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

const QUIET = { meta: { suppressGlobalError: true } }
const SILENT = { silent: true }

export function useStrategies() {
  return useQuery({
    queryKey: queryKeys.strategies.list,
    queryFn: () => apiClient.get('/strategies', SILENT),
    ...QUIET,
  })
}

export function useStrategyPerformance(strategyId: string) {
  return useQuery({
    queryKey: [...queryKeys.strategies.all, 'performance', strategyId],
    queryFn: () =>
      apiClient.get('/strategies/{strategy_id}/performance', { path: { strategy_id: strategyId }, ...SILENT }),
    staleTime: 5 * 60 * 1000,
    ...QUIET,
  })
}
