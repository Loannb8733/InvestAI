import { formatCurrency } from '@/lib/utils'
import type { DisplayThresholds } from '@/types'
import type { AssetPrediction, MarketSentiment, Severity, UnifiedAlert } from './types'

const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 }

function predictionAlerts(pred: AssetPrediction, strongTrend: number): UnifiedAlert[] {
  const items: UnifiedAlert[] = []
  if (pred.predicted_price < pred.support_level && pred.support_level > 0) {
    items.push({
      symbol: pred.symbol,
      type: 'support_break',
      message: `${pred.symbol} pourrait casser son support à ${formatCurrency(pred.support_level)}`,
      severity: 'high',
      icon: 'shield',
      source: 'prediction',
    })
  }
  if (pred.predicted_price > pred.resistance_level && pred.resistance_level > 0) {
    items.push({
      symbol: pred.symbol,
      type: 'breakout',
      message: `${pred.symbol} pourrait franchir sa résistance à ${formatCurrency(pred.resistance_level)}`,
      severity: 'medium',
      icon: 'trending_up',
      source: 'prediction',
    })
  }
  if (pred.trend_strength > strongTrend) {
    items.push({
      symbol: pred.symbol,
      type: 'strong_trend',
      message: `Tendance ${pred.trend === 'bullish' ? 'haussière' : 'baissière'} forte sur ${pred.symbol} (${pred.trend_strength.toFixed(0)}%)`,
      severity: pred.trend === 'bearish' ? 'high' : 'low',
      icon: pred.trend === 'bullish' ? 'trending_up' : 'trending_down',
      source: 'prediction',
    })
  }
  return items
}

function sentimentAlert(signal: MarketSentiment['signals'][number]): UnifiedAlert {
  return {
    type: signal.type,
    message: signal.message,
    severity: signal.type === 'sell' ? 'high' : signal.type === 'buy' ? 'low' : 'medium',
    icon: signal.type === 'buy' ? 'trending_up' : signal.type === 'sell' ? 'trending_down' : 'zap',
    source: 'signal',
  }
}

export function unifiedAlerts(
  predictions: AssetPrediction[] | undefined,
  sentiment: MarketSentiment | undefined,
  thresholds: DisplayThresholds
): UnifiedAlert[] {
  const items = [
    ...(predictions ?? []).flatMap((pred) => predictionAlerts(pred, thresholds.trend_strength.strong)),
    ...(sentiment?.signals ?? []).map(sentimentAlert),
  ]
  return items.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
}
