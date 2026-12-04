import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

const QUIET = { meta: { suppressGlobalError: true } }

export function usePlannedOrderQueue() {
  return useQuery({
    queryKey: queryKeys.predictions.plannedOrders,
    queryFn: () => apiClient.get('/predictions/planned-orders'),
    staleTime: 30 * 1000,
    ...QUIET,
  })
}

export function useStrategies() {
  return useQuery({
    queryKey: queryKeys.strategies.list,
    queryFn: () => apiClient.get('/strategies'),
  })
}

export function useStrategyPerformance(strategyId: string) {
  return useQuery({
    queryKey: [...queryKeys.strategies.all, 'performance', strategyId],
    queryFn: () => apiClient.get('/strategies/{strategy_id}/performance', { path: { strategy_id: strategyId } }),
    staleTime: 5 * 60 * 1000,
    ...QUIET,
  })
}
