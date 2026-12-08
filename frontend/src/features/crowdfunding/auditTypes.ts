interface GuaranteeInfo {
  type: string
  rank: string | null
  description: string
  strength: 'forte' | 'moyenne' | 'faible'
}

interface InvestmentSimulation {
  investment_amount: number
  duration_months: number
  tri_percent: number
  gross_interest: number
  tax_amount: number
  net_interest: number
  monthly_gross_return: number
  total_at_end: number
  roi_net_percent: number
}

export interface ConcentrationAxis {
  score: number
  detail?: string
}

export interface ProjectAudit {
  id: string
  project_id: string | null
  file_names: string[]
  document_type: string | null
  project_name: string | null
  operator: string | null
  location: string | null
  tri: number | null
  duration_min: number | null
  duration_max: number | null
  collection_amount: number | null
  margin_percent: number | null
  ltv: number | null
  ltc: number | null
  pre_sales_percent: number | null
  equity_contribution: number | null
  guarantees: GuaranteeInfo[]
  admin_status: string | null
  score_operator: number | null
  score_location: number | null
  score_guarantees: number | null
  score_risk_return: number | null
  score_admin: number | null
  risk_score: number | null
  points_forts: string[]
  points_vigilance: string[]
  red_flags: string[]
  verdict: 'INVESTIR' | 'VIGILANCE' | 'NE_PAS_INVESTIR'
  analysis_source?: string | null
  suggested_investment: number | null
  diversification_impact: string | null
  correlation_score: number | null
  portfolio_concentration: Record<string, ConcentrationAxis | number> | null
  investment_simulation: InvestmentSimulation | null
  created_at: string
}
