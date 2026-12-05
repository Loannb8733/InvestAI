import type { ConditionInfo } from './types'

export const isAutoCondition = (condition: string) =>
  condition === 'target_break_even' || condition === 'volatility_spike'

const find = (conditions: ConditionInfo[] | undefined, value: string) => conditions?.find((c) => c.value === value)

export const isPortfolioCondition = (conditions: ConditionInfo[] | undefined, value: string) =>
  find(conditions, value)?.is_portfolio ?? false

export const thresholdUnit = (conditions: ConditionInfo[] | undefined, value: string) =>
  find(conditions, value)?.threshold_unit ?? null

export const conditionLabel = (conditions: ConditionInfo[] | undefined, value: string) =>
  find(conditions, value)?.label || value

const PLACEHOLDERS: Record<string, string> = {
  concentration_hhi: 'Ex : 0,30',
  portfolio_drawdown: 'Ex : 15',
  allocation_drift: 'Ex : 10',
}

export const thresholdPlaceholder = (condition: string) => PLACEHOLDERS[condition] ?? 'Ex : 50000'

const plain = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const share = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 2 })
const pct = (value: number) => share.format(value / 100)

export const VOLATILITY_TRIGGER = `Auto (> ${pct(20)})`

export function thresholdText(condition: string, threshold: number): string | null {
  if (condition === 'allocation_drift') return `${plain.format(threshold)} pts`
  if (condition === 'concentration_hhi') return plain.format(threshold)
  if (condition === 'portfolio_drawdown' || condition.includes('percent') || condition.includes('change')) return pct(threshold)
  return null
}
