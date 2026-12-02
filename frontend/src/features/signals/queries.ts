import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

const ANALYTICS_TIMEOUT_MS = 120000
const FIVE_MINUTES = 5 * 60 * 1000
const QUIET = { meta: { suppressGlobalError: true } }
const SILENT = { silent: true }
const SLOW = { silent: true, timeout: ANALYTICS_TIMEOUT_MS }

export function usePortfolioPredictions(days: number) {
  return useQuery({
    queryKey: queryKeys.predictions.portfolio(days),
    queryFn: () => apiClient.get('/predictions/portfolio', { query: { days }, ...SILENT }),
    placeholderData: keepPreviousData,
    ...QUIET,
  })
}

export function useMarketSentiment() {
  return useQuery({
    queryKey: queryKeys.predictions.marketSentiment,
    queryFn: () => apiClient.get('/predictions/sentiment', SILENT),
    ...QUIET,
  })
}

export function useMarketCycle(banner = false) {
  return useQuery({
    queryKey: queryKeys.predictions.marketCycle,
    queryFn: () => apiClient.get('/predictions/market-cycle', SILENT),
    ...QUIET,
    ...(banner ? { staleTime: FIVE_MINUTES } : {}),
  })
}

export function useBacktest(days: number) {
  return useQuery({
    queryKey: queryKeys.predictions.backtest(days),
    queryFn: () => apiClient.get('/predictions/backtest', { query: { days }, ...SILENT }),
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export function useMarketEvents() {
  return useQuery({
    queryKey: queryKeys.predictions.marketEvents,
    queryFn: () => apiClient.get('/predictions/events', SILENT),
    staleTime: 10 * 60 * 1000,
    ...QUIET,
  })
}

export function useTrackRecord(symbol: string | null) {
  return useQuery({
    queryKey: queryKeys.predictions.trackRecord(symbol ?? ''),
    queryFn: () =>
      apiClient.get('/predictions/track-record/{symbol}', { path: { symbol: symbol ?? '' }, query: { limit: 20 }, ...SILENT }),
    enabled: symbol !== null,
    ...QUIET,
  })
}

export function useTopAlpha() {
  return useQuery({
    queryKey: queryKeys.predictions.topAlpha,
    queryFn: () => apiClient.get('/predictions/top-alpha', SLOW),
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export function useStrategyMap() {
  return useQuery({
    queryKey: queryKeys.predictions.strategyMap,
    queryFn: () => apiClient.get('/predictions/strategy-map', SLOW),
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export function usePlannedOrders() {
  return useQuery({
    queryKey: queryKeys.predictions.plannedOrders,
    queryFn: () => apiClient.get('/predictions/planned-orders', SILENT),
    staleTime: 30 * 1000,
    ...QUIET,
  })
}

export function useAnomaliesImpact() {
  return useQuery({
    queryKey: queryKeys.smartInsights.anomaliesImpact,
    queryFn: () => apiClient.get('/smart-insights/anomalies-impact', SLOW),
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export function useSignalSimulation() {
  return useMutation({
    mutationFn: (params: { symbol: string; amount_eur: number }) =>
      apiClient.get('/predictions/validate-signal', { query: params, ...SLOW }),
  })
}
