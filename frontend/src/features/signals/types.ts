import type { Schema } from '@/shared/api/client'

export type AssetPrediction = Schema<'PortfolioAssetPrediction'>
export type PredictionSummary = Schema<'PortfolioPredictionSummary'>
export type MarketSentiment = Schema<'MarketSentimentResponse'>
export type MarketCycle = Schema<'MarketCycleResponse'>
export type TopBottomEstimates = Schema<'TopBottomEstimates'>
export type Backtest = Schema<'BacktestResponse'>
export type TrackRecord = Schema<'TrackRecordResponse'>
export type ScoredAsset = Schema<'ScoredAsset'>
export type StrategyRow = Schema<'StrategyRow'>
export type SignalValidation = Schema<'SignalValidationResponse'>
export type MarketEvent = Schema<'MarketEventResponse'>
export type AnomalyImpact = Schema<'AnomalyImpactResponse'>

export interface ChartPoint {
  date: string
  price?: number
  confidence_low?: number
  confidence_high?: number
  actual?: number
  predicted_past?: number
  isToday: boolean
}

export type Severity = 'high' | 'medium' | 'low'

export interface UnifiedAlert {
  symbol?: string
  type: string
  message: string
  severity: Severity
  icon: string
  source: string
}

export interface AssetAccuracyRow {
  symbol: string
  hitRate: number | null
  mape: number | null
  skillScore: number | null
  nSamples: number
  significant: boolean
}

export interface AccuracyReport {
  rows: AssetAccuracyRow[]
  overallMape: number | null
  overallDirection: number | null
  nVerified: number
  horizonDays: number
}

export interface ModelAccuracy {
  hitRate: number | null
  mape: number | null
  backtestHitRate: number | null
  level: 'high' | 'medium' | 'low'
  source: 'backtest' | 'predictions' | null
}
