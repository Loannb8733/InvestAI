import { describe, expect, it } from 'vitest'
import { DEFAULT_DISPLAY_THRESHOLDS } from '@/types'
import { unifiedAlerts } from './alerts'
import { chartPoints, formatPrice } from './chart'
import type { AssetPrediction, MarketSentiment } from './types'

function prediction(overrides: Partial<AssetPrediction> = {}): AssetPrediction {
  return {
    symbol: 'BTC',
    name: 'Bitcoin',
    asset_type: 'crypto',
    current_price: 50000,
    predicted_price: 55000,
    change_percent: 10,
    trend: 'bullish',
    trend_strength: 8,
    recommendation: 'Acheter',
    model_used: 'ensemble',
    predictions: [{ date: '2026-03-28', price: 55000, confidence_low: 52000, confidence_high: 58000 }],
    support_level: 48000,
    resistance_level: 60000,
    ...overrides,
  }
}

function sentiment(overrides: Partial<MarketSentiment> = {}): MarketSentiment {
  return { overall_sentiment: 'bullish', sentiment_score: 70, fear_greed_index: 65, market_phase: 'markup', signals: [], ...overrides }
}

const alertsFor = (predictions: AssetPrediction[], market = sentiment()) =>
  unifiedAlerts(predictions, market, DEFAULT_DISPLAY_THRESHOLDS)

describe('alertes unifiées', () => {
  it('signale une cassure de support quand le prix prédit passe sous le support', () => {
    const alerts = alertsFor([prediction({ predicted_price: 45000 })]).filter((a) => a.type === 'support_break')
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toMatchObject({ severity: 'high', symbol: 'BTC' })
  })

  it('signale une cassure de résistance quand le prix prédit la dépasse', () => {
    const alerts = alertsFor([prediction({ predicted_price: 62000 })]).filter((a) => a.type === 'breakout')
    expect(alerts).toHaveLength(1)
    expect(alerts[0].severity).toBe('medium')
  })

  it('ne signale rien quand le prix reste entre support et résistance', () => {
    expect(alertsFor([prediction({ trend_strength: 2 })])).toEqual([])
  })

  it('ignore un support ou une résistance nuls', () => {
    const flat = prediction({ current_price: 0, predicted_price: 0, support_level: 0, resistance_level: 0, change_percent: 0 })
    expect(alertsFor([flat]).filter((a) => a.type === 'support_break')).toEqual([])
  })

  it('mêle signaux de marché et alertes prédictives, les plus graves en tête', () => {
    const market = sentiment({ signals: [{ type: 'buy', message: 'Signal achat', action: 'buy' }] })
    const alerts = alertsFor([prediction({ predicted_price: 45000, trend_strength: 2 })], market)
    expect(alerts.map((a) => a.severity)).toEqual(['high', 'low'])
  })
})

describe('graphique de projection', () => {
  it('n’a aucun point sans actif choisi', () => {
    expect(chartPoints(undefined, false)).toEqual([])
  })

  it('commence par le cours du jour, suivi des points prédits', () => {
    const points = chartPoints(prediction(), true)
    expect(points[0]).toMatchObject({ date: 'Auj.', price: 50000, actual: 50000, isToday: true })
    expect(points).toHaveLength(2)
  })

  it('place les prévisions passées vérifiées avant le cours du jour en mode réalité', () => {
    const records = [
      { date: null, target_date: '2026-03-20', predicted_price: 49000, actual_price: 50500, confidence_low: null, confidence_high: null, mape: 3, direction_correct: true, ci_covered: true },
      { date: null, target_date: '2026-03-10', predicted_price: 47000, actual_price: 48000, confidence_low: null, confidence_high: null, mape: 2, direction_correct: true, ci_covered: true },
      { date: null, target_date: null, predicted_price: 1, actual_price: null, confidence_low: null, confidence_high: null, mape: null, direction_correct: null, ci_covered: null },
    ]
    const points = chartPoints(prediction(), true, records)
    expect(points.map((p) => p.actual)).toEqual([48000, 50500, 50000, undefined])
    expect(points[0].predicted_past).toBe(47000)
    expect(chartPoints(prediction(), false, records)[0].date).toBe('Auj.')
  })

  it('formate les prix de toutes les grandeurs', () => {
    expect(formatPrice(0)).toBe('0')
    expect(formatPrice(50000)).toBeTruthy()
    expect(formatPrice(0.000012)).toMatch(/e-/)
    expect(formatPrice(0.5)).toBe('0.500000')
  })
})
