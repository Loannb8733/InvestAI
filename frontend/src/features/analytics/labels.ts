export interface MarketMode {
  isBearMode: boolean
  isBullMode: boolean
}

const ASSET_CLASSES: Record<string, string> = {
  crypto: 'Crypto',
  stock: 'Actions',
  etf: 'ETF',
  real_estate: 'Immobilier',
  bond: 'Obligations',
  crowdfunding: 'Crowdfunding',
  stablecoin: 'Stablecoins',
  other: 'Autres',
}

const HEALTH_STATUSES: Record<string, string> = {
  excellent: 'Excellent',
  good: 'Bon',
  fair: 'Correct',
  poor: 'Faible',
  critical: 'Critique',
  unknown: 'Indéterminé',
}

const INSIGHT_CATEGORIES: Record<string, string> = {
  performance: 'Performance',
  risk: 'Risque',
  diversification: 'Diversification',
  rebalancing: 'Rééquilibrage',
  anomaly: 'Anomalie',
  opportunity: 'Opportunité',
}

const ANOMALY_TYPES: Record<string, string> = {
  price_spike: 'Hausse anormale',
  price_drop: 'Baisse anormale',
  unknown: 'Mouvement anormal',
}

const ACTION_TARGETS: Record<string, string> = {
  PORTFOLIO: 'portefeuille',
  CASH: 'liquidités',
}

const labelOf = (labels: Record<string, string>) => (value: string) => labels[value] ?? value

export const assetClass = labelOf(ASSET_CLASSES)
export const healthStatus = labelOf(HEALTH_STATUSES)
export const insightCategory = labelOf(INSIGHT_CATEGORIES)
export const anomalyType = labelOf(ANOMALY_TYPES)
export const actionTarget = labelOf(ACTION_TARGETS)

export function actionLabel(action: string, { isBearMode, isBullMode }: MarketMode) {
  if (action === 'buy') return isBearMode ? 'Accumuler' : 'Acheter'
  if (action === 'hold') return 'Conserver'
  return isBullMode ? 'Prendre profits' : 'Vendre'
}
