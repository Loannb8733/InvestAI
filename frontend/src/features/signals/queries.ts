import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'

const ANALYTICS_TIMEOUT_MS = 120000
const FIVE_MINUTES = 5 * 60 * 1000
const QUIET = { meta: { suppressGlobalError: true } }

export function usePortfolioPredictions(days: number) {
  return useQuery({
    queryKey: queryKeys.predictions.portfolio(days),
    queryFn: () => apiClient.get('/predictions/portfolio', { query: { days } }),
    placeholderData: keepPreviousData,
  })
}

export function usePriceAnomalies() {
  return useQuery({
    queryKey: queryKeys.predictions.anomalies,
    queryFn: () => apiClient.get('/predictions/anomalies'),
  })
}

export function useMarketSentiment() {
  return useQuery({
    queryKey: queryKeys.predictions.marketSentiment,
    queryFn: () => apiClient.get('/predictions/sentiment'),
  })
}

export function useMarketCycle(banner = false) {
  return useQuery({
    queryKey: queryKeys.predictions.marketCycle,
    queryFn: () => apiClient.get('/predictions/market-cycle'),
    ...(banner ? { staleTime: FIVE_MINUTES, ...QUIET } : {}),
  })
}

export function useBacktest(days: number) {
  return useQuery({
    queryKey: queryKeys.predictions.backtest(days),
    queryFn: () => apiClient.get('/predictions/backtest', { query: { days } }),
    staleTime: FIVE_MINUTES,
  })
}

export function useMarketEvents() {
  return useQuery({
    queryKey: queryKeys.predictions.marketEvents,
    queryFn: () => apiClient.get('/predictions/events'),
    staleTime: 10 * 60 * 1000,
    ...QUIET,
  })
}

export function useTrackRecord(symbol: string) {
  return useQuery({
    queryKey: queryKeys.predictions.trackRecord(symbol),
    queryFn: () => apiClient.get('/predictions/track-record/{symbol}', { path: { symbol }, query: { limit: 20 } }),
  })
}

export function useTopAlpha() {
  return useQuery({
    queryKey: queryKeys.predictions.topAlpha,
    queryFn: () => apiClient.get('/predictions/top-alpha', { timeout: ANALYTICS_TIMEOUT_MS }),
    staleTime: FIVE_MINUTES,
  })
}

export function useStrategyMap() {
  return useQuery({
    queryKey: queryKeys.predictions.strategyMap,
    queryFn: () => apiClient.get('/predictions/strategy-map', { timeout: ANALYTICS_TIMEOUT_MS }),
    staleTime: FIVE_MINUTES,
  })
}

export function usePlannedOrders() {
  return useQuery({
    queryKey: queryKeys.predictions.plannedOrders,
    queryFn: () => apiClient.get('/predictions/planned-orders'),
    staleTime: 30 * 1000,
  })
}

export function useAnomaliesImpact() {
  return useQuery({
    queryKey: queryKeys.smartInsights.anomaliesImpact,
    queryFn: () => apiClient.get('/smart-insights/anomalies-impact', { timeout: ANALYTICS_TIMEOUT_MS }),
    staleTime: FIVE_MINUTES,
    ...QUIET,
  })
}

export function useSignalSimulation() {
  return useMutation({
    mutationFn: (params: { symbol: string; amount_eur: number }) =>
      apiClient.get('/predictions/validate-signal', { query: params, timeout: ANALYTICS_TIMEOUT_MS }),
  })
}
