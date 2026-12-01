import type { AccuracyReport, AssetPrediction, Backtest, ModelAccuracy } from './types'

export function modelAccuracy(backtest: Backtest | undefined, predictions: AssetPrediction[] | undefined): ModelAccuracy {
  const mape = backtest?.overall_mape ?? null
  const backtestHitRate = backtest?.overall_direction_accuracy ?? null

  let hitRate: number | null = backtestHitRate
  let source: ModelAccuracy['source'] = backtestHitRate != null ? 'backtest' : null
  if (hitRate == null && predictions && predictions.length > 0) {
    const sampled = predictions.filter(
      (p): p is AssetPrediction & { hit_rate: number } => (p.hit_rate_n_samples ?? 0) > 0 && p.hit_rate != null
    )
    if (sampled.length > 0) {
      hitRate = sampled.reduce((sum, p) => sum + p.hit_rate, 0) / sampled.length
      source = 'predictions'
    }
  }

  const level = hitRate == null ? 'low' : hitRate >= 60 ? 'high' : hitRate >= 50 ? 'medium' : 'low'
  return { hitRate, mape, backtestHitRate, level, source }
}

export function accuracyReport(
  backtest: Backtest | undefined,
  predictions: AssetPrediction[] | undefined,
  horizonDays: number
): AccuracyReport {
  const assets = backtest?.assets ?? []
  const mapeBySymbol = new Map(assets.map((a) => [a.symbol.toUpperCase(), a.avg_mape] as const))

  const rows = (predictions ?? [])
    .map((p) => ({
      symbol: p.symbol,
      hitRate: p.hit_rate ?? null,
      mape: mapeBySymbol.get(p.symbol.toUpperCase()) ?? null,
      skillScore: p.skill_score ?? null,
      nSamples: p.hit_rate_n_samples ?? 0,
      significant: p.hit_rate_significant ?? false,
    }))
    .sort((a, b) => b.nSamples - a.nSamples)

  return {
    rows,
    overallMape: backtest?.overall_mape ?? null,
    overallDirection: backtest?.overall_direction_accuracy ?? null,
    nVerified: assets.reduce((sum, a) => sum + (a.samples ?? 0), 0),
    horizonDays,
  }
}
