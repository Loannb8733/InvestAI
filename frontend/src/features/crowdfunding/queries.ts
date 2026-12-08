import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { crowdfundingApi } from './api'

export function useCrowdfundingDashboard() {
  return useQuery({ queryKey: queryKeys.crowdfunding.dashboard, queryFn: crowdfundingApi.dashboard })
}
