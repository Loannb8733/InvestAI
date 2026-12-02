import { useMemo, useState } from 'react'
import { type DisplayThresholds, DEFAULT_DISPLAY_THRESHOLDS } from '@/types'
import { accuracyReport, modelAccuracy } from './accuracy'
import { unifiedAlerts } from './alerts'
import { chartPoints, showsSupportResistance } from './chart'
import { useBacktest, useMarketCycle, useMarketSentiment, usePortfolioPredictions, useTrackRecord } from './queries'

export function useSignalsData() {
  const [daysAhead, setDaysAhead] = useState(7)
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null)
  const [showReality, setShowReality] = useState(false)

  const portfolio = usePortfolioPredictions(daysAhead)
  const sentiment = useMarketSentiment()
  const marketCycle = useMarketCycle()
  const backtest = useBacktest(daysAhead)
  const trackRecord = useTrackRecord(selectedAsset)

  const predictions = portfolio.data?.predictions
  const summary = portfolio.data?.summary
  const dt = (portfolio.data?.display_thresholds as DisplayThresholds | null | undefined) ?? DEFAULT_DISPLAY_THRESHOLDS
  const selectedPrediction = predictions?.find((p) => p.symbol === selectedAsset)
  const records = trackRecord.data?.records

  const accuracy = useMemo(() => modelAccuracy(backtest.data, predictions), [backtest.data, predictions])
  const report = useMemo(() => accuracyReport(backtest.data, predictions, daysAhead), [backtest.data, predictions, daysAhead])
  const alerts = useMemo(() => unifiedAlerts(predictions, sentiment.data, dt), [predictions, sentiment.data, dt])
  const chartData = useMemo(
    () => chartPoints(selectedPrediction, showReality, records),
    [selectedPrediction, showReality, records]
  )

  return {
    daysAhead,
    setDaysAhead,
    selectedAsset,
    setSelectedAsset,
    showReality,
    setShowReality,
    predictions,
    predictionsError: portfolio.isError,
    retryPredictions: () => portfolio.refetch(),
    summary,
    dt,
    sentiment: sentiment.data,
    sentimentError: sentiment.isError,
    marketCycle: marketCycle.data,
    backtestData: backtest.data,
    loadingPredictions: portfolio.isLoading,
    loadingSentiment: sentiment.isLoading,
    loadingCycle: marketCycle.isLoading,
    loadingBacktest: backtest.isLoading,
    verifiedPredictions: records?.length ?? 0,
    selectedPrediction,
    chartData,
    showSupportResistance: showsSupportResistance(selectedPrediction, chartData),
    unifiedAlerts: alerts,
    totalAlerts: alerts.length,
    highAlerts: alerts.filter((a) => a.severity === 'high').length,
    modelAccuracy: accuracy,
    accuracyReport: report,
  }
}

export type SignalsData = ReturnType<typeof useSignalsData>
