import type { ComponentType } from 'react'

type Icon = ComponentType<{ className?: string }>

export interface ReportAction {
  label: string
  icon: Icon
  onClick?: () => void
}

export interface ReportCard {
  id: string
  title: string
  description: string
  icon: Icon
  color: string
  bgColor: string
  yearSelector?: boolean
  yearValue?: string
  onYearChange?: (year: string) => void
  unavailable?: boolean
  actions: ReportAction[]
}

export interface YearsState {
  list: number[]
  failed: boolean
  retry: () => void
  retrying: boolean
}

export interface TaxSummary {
  year: number
  nb_cessions: number
  total_cessions: number
  total_plus_values: number
  total_moins_values: number
  net_plus_value: number
  flat_tax_30: number
  ir_12_8: number
  ps_17_2: number
}

export type TaxSummaryWithRates = TaxSummary & {
  pfu_rate?: number
  pfu_total?: number
  pfu_ir?: number
  pfu_ps?: number
  exempt?: boolean
  exemption_threshold?: number
}

export type Allocations = Record<string, number>

export interface RebalanceOrder {
  category: string
  action: 'buy' | 'sell'
  amount_eur: number
  current_pct: number
  target_pct: number
  drift_pct: number
  estimated_gain: number
  estimated_tax: number
}

export interface RebalanceCategory {
  category: string
  label: string
  current_value: number
  current_pct: number
  target_pct: number
  drift_pct: number
  drift_eur: number
}

export interface RebalancingData {
  total_value: number
  categories: RebalanceCategory[]
  orders: RebalanceOrder[]
  total_sell_amount: number
  total_buy_amount: number
  total_estimated_gain: number
  total_estimated_tax: number
  hhi_before: number
  hhi_after: number
  pfu_rate?: number
}

export interface FeesAnalysis {
  total_fees: number
  nb_transactions_with_fees: number
  nb_frais_non_convertis?: number
  avg_monthly_fee: number
  by_month?: Record<string, number>
  by_exchange?: Record<string, number>
}

export interface TaxLossOpportunity {
  symbol: string
  asset_type: string
  avg_buy_price: number
  current_price: number
  current_value: number
  unrealized_loss: number
  unrealized_loss_pct: number
  potential_tax_saving: number
}

export interface HarvestRow extends TaxLossOpportunity {
  displayedSaving: number | null
}

export interface TaxLossHarvesting {
  nb_candidates: number
  total_harvestable: number
  note: string
  opportunities: TaxLossOpportunity[]
}

export interface PassiveIncome {
  nb_events: number
  nb_sans_cours: number
  total_income: number
  avg_monthly: number
  projected_annual: number
  by_month?: Record<string, number>
  by_type?: Record<string, number>
  by_asset?: Record<string, number>
}

export interface DcaPoint {
  month: string
  invested: number
  value: number
}

export interface DcaBacktest {
  error?: string
  start_date?: string
  total_invested: number
  nb_months: number
  current_value: number
  gain_loss: number
  gain_loss_pct: number
  avg_buy_price: number
  current_price: number
  monthly_history?: DcaPoint[]
}
