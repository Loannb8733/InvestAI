import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'
import type { Goal, GoalProjection, SavedScenario } from './types'

export function useGoals() {
  return useQuery<Goal[]>({
    queryKey: queryKeys.goals.list,
    queryFn: () => apiClient.get('/goals'),
  })
}

export function useGoalProjection(goalId: string, monthlyContribution: number) {
  return useQuery<GoalProjection>({
    queryKey: queryKeys.goals.projection(goalId, monthlyContribution),
    queryFn: () =>
      apiClient.get('/goals/{goal_id}/projection', {
        path: { goal_id: goalId },
        query: { monthly_contribution: monthlyContribution },
      }),
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
}

export function usePortfolioValue() {
  const { data } = useQuery({
    queryKey: queryKeys.dashboard.metrics(0),
    queryFn: () => apiClient.get('/dashboard', { query: { days: 0 } }),
  })
  return data?.total_value ?? 0
}

export function useSavedScenarios() {
  return useQuery<SavedScenario[]>({
    queryKey: queryKeys.simulations.list,
    queryFn: () => apiClient.get('/simulations') as Promise<SavedScenario[]>,
  })
}
