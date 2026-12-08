import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { crowdfundingApi } from '../api'
import { QUIET } from '../queries'

export function usePerformance() {
  return useQuery({ queryKey: queryKeys.crowdfunding.performance, queryFn: crowdfundingApi.performance, ...QUIET })
}

export function useTaxReport(year: number, enabled: boolean) {
  return useQuery({
    queryKey: [...queryKeys.crowdfunding.all, 'tax-report', year],
    queryFn: () => crowdfundingApi.taxReport(year),
    enabled,
    ...QUIET,
  })
}
