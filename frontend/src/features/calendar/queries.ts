import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

export function useEventTypes() {
  return useQuery({
    queryKey: queryKeys.calendar.eventTypes,
    queryFn: () => apiClient.get('/calendar/event-types'),
    staleTime: 10 * 60_000,
  })
}

export function useCalendarEvents(showCompleted: boolean, incomeOnly: boolean) {
  return useQuery({
    queryKey: queryKeys.calendar.events(showCompleted, incomeOnly),
    queryFn: () => apiClient.get('/calendar', { query: { show_completed: showCompleted, income_only: incomeOnly || undefined } }),
  })
}

export function useUpcomingEvents() {
  return useQuery({
    queryKey: queryKeys.calendar.upcoming(),
    queryFn: () => apiClient.get('/calendar/upcoming', { query: { days: 30 } }),
  })
}

export function useCalendarSummary() {
  return useQuery({
    queryKey: queryKeys.calendar.summary,
    queryFn: () => apiClient.get('/calendar/summary'),
  })
}

export function usePassiveIncome() {
  return useQuery({
    queryKey: queryKeys.calendar.passiveIncome,
    queryFn: () => apiClient.get('/calendar/passive-income'),
  })
}

export function useMarketEvents() {
  return useQuery({
    queryKey: queryKeys.calendar.marketEvents,
    queryFn: () => apiClient.get('/predictions/events'),
    staleTime: 5 * 60_000,
  })
}
