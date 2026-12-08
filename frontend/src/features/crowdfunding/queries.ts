import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { crowdfundingApi } from './api'

export const QUIET = { meta: { suppressGlobalError: true } }

export function useCrowdfundingDashboard() {
  return useQuery({
    queryKey: queryKeys.crowdfunding.dashboard,
    queryFn: crowdfundingApi.dashboard,
    ...QUIET,
  })
}
