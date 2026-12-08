import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { counted } from '@/lib/utils'
import { clientErrorMessage } from '@/shared/api/errors'
import { failed } from '@/shared/api/notify'
import { crowdfundingApi } from '../api'
import { QUIET } from '../queries'

const TOO_MANY = 'Trop de synchronisations, réessaie dans une minute.'

const status = (error: unknown) => (error as { response?: { status?: number } } | undefined)?.response?.status

const syncMessage = (error: unknown) => (status(error) === 429 ? TOO_MANY : clientErrorMessage(error))

export function useCashflowSchedule() {
  return useQuery({
    queryKey: [...queryKeys.crowdfunding.all, 'cashflow-schedule'],
    queryFn: crowdfundingApi.cashflowSchedule,
    ...QUIET,
  })
}

export function useSyncCalendar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: crowdfundingApi.syncCalendar,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.calendar.all })
      const count = result?.synced_events ?? 0
      toast({ title: 'Calendrier synchronisé', description: `${counted(count, 'échéance mise', 'échéances mises')} à jour` })
    },
    onError: failed('Synchronisation impossible', syncMessage),
  })
}
