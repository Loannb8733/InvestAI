export type RepaymentType = 'in_fine' | 'amortizable'
export type ProjectStatus = 'funding' | 'active' | 'completed' | 'delayed' | 'defaulted'

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  funding: 'En cours de levée',
  active: 'Actif',
  completed: 'Terminé',
  delayed: 'En retard',
  defaulted: 'Défaut',
}

export const STATUS_COLORS: Record<ProjectStatus, string> = {
  funding: 'bg-warning/10 text-warning',
  active: 'bg-gain/10 text-gain',
  completed: 'bg-accent/10 text-accent',
  delayed: 'bg-warning/10 text-warning',
  defaulted: 'bg-loss/10 text-loss',
}

interface ProjectDocument {
  id: string
  project_id: string
  file_name: string
  file_size: number
  audit_id: string | null
  created_at: string
}

export type PaymentType = 'interest' | 'capital' | 'both'

interface CrowdfundingRepayment {
  id: string
  project_id: string
  payment_date: string
  amount: number
  payment_type: PaymentType
  interest_amount: number | null
  capital_amount: number | null
  tax_amount: number | null
  notes: string | null
  created_at: string
}

export type ScheduleStatus = 'paid' | 'pending' | 'overdue'
export type InterestFrequency = 'at_maturity' | 'monthly' | 'quarterly' | 'semi_annual' | 'annual'

export interface PaymentScheduleEntry {
  id: string
  project_id: string
  due_date: string
  expected_capital: number
  expected_interest: number
  is_completed: boolean
  completed_at: string | null
  repayment_id: string | null
  status: ScheduleStatus
}

export interface CrowdfundingProject {
  id: string
  asset_id: string
  platform: string
  project_name: string | null
  description: string | null
  project_url: string | null
  invested_amount: number
  annual_rate: number
  duration_months: number
  repayment_type: RepaymentType
  interest_frequency: InterestFrequency | null
  tax_rate: number
  delay_months: number
  start_date: string | null
  estimated_end_date: string | null
  actual_end_date: string | null
  status: ProjectStatus
  total_received: number
  created_at: string
  updated_at: string
  projected_total_interest: number | null
  projected_interest_gross: number | null
  interest_earned: number | null
  progress_percent: number | null
  documents: ProjectDocument[]
  repayments: CrowdfundingRepayment[]
  schedule: PaymentScheduleEntry[]
}

export interface CrowdfundingDashboard {
  total_invested: number
  total_received: number
  total_interest_received: number
  total_interest_net?: number
  total_capital_repaid: number
  capital_outstanding: number
  defaulted_outstanding: number
  total_referral?: number
  projected_annual_interest: number
  weighted_average_rate: number
  active_count: number
  completed_count: number
  delayed_count: number
  defaulted_count: number
  funding_count: number
  next_maturity: string | null
  platform_breakdown: Record<string, number>
  platform_breakdown_outstanding?: Record<string, number>
  projects: CrowdfundingProject[]
}

interface CashflowProjectAmount {
  name: string
  amount: number
}

export interface CashflowMonth {
  month: string
  expected_capital: number
  expected_interest: number
  total: number
  projects: CashflowProjectAmount[]
}

interface TaxReportPlatform {
  platform: string
  gross_interest: number
  tax_withheld: number
  net_interest: number
  theoretical_pfu: number
  withholding_gap: boolean
  nb_payments: number
}

export interface CrowdfundingTaxReport {
  year: number
  platforms: TaxReportPlatform[]
  total_gross_interest: number
  total_tax_withheld: number
  total_net_interest: number
  total_theoretical_pfu: number
  nb_payments: number
}

interface StressTestCashflow {
  date: string
  capital: number
  interest: number
  total: number
  is_delayed: boolean
}

export interface StressTestResult {
  project_id: string
  delay_months: number
  base_irr: number | null
  stressed_irr: number | null
  irr_delta: number | null
  cashflows: StressTestCashflow[]
}

export interface CrowdfundingPerformanceItem {
  id: string
  project_name: string | null
  platform: string
  status: ProjectStatus
  invested_amount: number
  annual_rate: number
  duration_months: number
  repayment_type: RepaymentType
  projected_total_interest: number
  projected_interest_gross: number
  total_received: number
  interest_earned: number
  realized_xirr: number | null
  xirr_gap: number | null
  elapsed_months: number
  progress_percent: number
  on_track: boolean
  start_date: string | null
  estimated_end_date: string | null
}
