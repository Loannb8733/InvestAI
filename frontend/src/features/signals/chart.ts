import { formatCurrency } from '@/lib/utils'
import type { AssetPrediction, ChartPoint, TrackRecord } from './types'

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

function realityPoints(records: TrackRecord['records']): ChartPoint[] {
  return records
    .filter((r): r is typeof r & { target_date: string; actual_price: number } => r.target_date != null && r.actual_price != null)
    .sort((a, b) => a.target_date.localeCompare(b.target_date))
    .map((r) => ({
      date: dateLabel(r.target_date),
      actual: r.actual_price,
      predicted_past: r.predicted_price ?? undefined,
      isToday: false,
    }))
}

export function chartPoints(
  prediction: AssetPrediction | undefined,
  showReality: boolean,
  records: TrackRecord['records'] = []
): ChartPoint[] {
  if (!prediction?.predictions) return []
  const today: ChartPoint = {
    date: 'Auj.',
    price: prediction.current_price,
    confidence_low: prediction.current_price,
    confidence_high: prediction.current_price,
    actual: showReality ? prediction.current_price : undefined,
    isToday: true,
  }
  const future = prediction.predictions.map((p) => ({
    date: dateLabel(p.date),
    price: p.price,
    confidence_low: p.confidence_low,
    confidence_high: p.confidence_high,
    isToday: false,
  }))
  return [...(showReality ? realityPoints(records) : []), today, ...future]
}

export function showsSupportResistance(prediction: AssetPrediction | undefined, points: ChartPoint[]) {
  if (!prediction || points.length === 0) return false
  const prices = points.flatMap((d) =>
    [d.price, d.confidence_low, d.confidence_high, d.actual].filter((v): v is number => v != null)
  )
  if (prices.length === 0) return false
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const range = max - min || max * 0.1
  const support = prediction.support_level
  const resistance = prediction.resistance_level
  return support > 0 && resistance > 0 && support > min - range * 2 && resistance < max + range * 2
}

export function formatPrice(value: number) {
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1) return formatCurrency(value).replace(/[€\s]/g, '')
  if (abs < 0.0001) {
    const match = abs.toFixed(10).match(/^0\.0*/)
    const zeros = match ? match[0].length - 2 : 0
    return `${(abs * Math.pow(10, zeros)).toFixed(2)}e-${zeros}`
  }
  return abs.toFixed(6)
}
