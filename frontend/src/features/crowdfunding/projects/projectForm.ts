import type { Schema } from '@/shared/api/client'
import type { CrowdfundingProject, InterestFrequency, ProjectStatus, RepaymentType } from '../types'

export const INTEREST_FREQUENCY_LABELS: Record<InterestFrequency, string> = {
  at_maturity: 'À maturité',
  monthly: 'Mensuel',
  quarterly: 'Trimestriel',
  semi_annual: 'Semestriel',
  annual: 'Annuel',
}

export const PLATFORMS = ['Anaxago', 'Wiseed', 'Raizers', 'Homunity', 'ClubFunding', 'Fundimmo', 'October', 'Enerfip', 'Lendopolis', 'Tokimo', 'Autre']

export interface ProjectForm {
  platform: string
  project_name: string
  invested_amount: string
  annual_rate: string
  duration_months: string
  repayment_type: RepaymentType
  interest_frequency: InterestFrequency
  tax_rate: string
  delay_months: string
  start_date: string
  estimated_end_date: string
  status: ProjectStatus
  description: string
  project_url: string
}

export type ProjectPayload = Schema<'CrowdfundingProjectCreate'>

export const emptyForm: ProjectForm = {
  platform: '',
  project_name: '',
  invested_amount: '',
  annual_rate: '',
  duration_months: '',
  repayment_type: 'in_fine',
  interest_frequency: 'at_maturity',
  tax_rate: '30',
  delay_months: '0',
  start_date: '',
  estimated_end_date: '',
  status: 'active',
  description: '',
  project_url: '',
}

export function toPayload(form: ProjectForm): ProjectPayload {
  return {
    platform: form.platform,
    project_name: form.project_name,
    invested_amount: parseFloat(form.invested_amount),
    annual_rate: parseFloat(form.annual_rate),
    duration_months: parseInt(form.duration_months),
    repayment_type: form.repayment_type,
    interest_frequency: form.repayment_type === 'in_fine' ? form.interest_frequency : 'monthly',
    tax_rate: parseFloat(form.tax_rate) || 30,
    delay_months: parseInt(form.delay_months) || 0,
    status: form.status,
    ...(form.start_date ? { start_date: form.start_date } : {}),
    ...(form.estimated_end_date ? { estimated_end_date: form.estimated_end_date } : {}),
    ...(form.description ? { description: form.description } : {}),
    ...(form.project_url ? { project_url: form.project_url } : {}),
  }
}

export function fromProject(p: CrowdfundingProject): ProjectForm {
  return {
    platform: p.platform,
    project_name: p.project_name || '',
    invested_amount: String(p.invested_amount),
    annual_rate: String(p.annual_rate),
    duration_months: String(p.duration_months),
    repayment_type: p.repayment_type,
    interest_frequency: p.interest_frequency || 'at_maturity',
    tax_rate: String(p.tax_rate ?? 30),
    delay_months: String(p.delay_months ?? 0),
    start_date: p.start_date || '',
    estimated_end_date: p.estimated_end_date || '',
    status: p.status,
    description: p.description || '',
    project_url: p.project_url || '',
  }
}

export function isFormIncomplete(form: ProjectForm) {
  return !form.platform || !form.project_name || !form.invested_amount || !form.annual_rate || !form.duration_months
}
