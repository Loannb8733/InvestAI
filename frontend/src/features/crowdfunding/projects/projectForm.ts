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

const LIMITS: Array<[keyof ProjectForm, (value: number) => boolean, string]> = [
  ['invested_amount', (v) => v > 0, 'Le montant doit être supérieur à 0.'],
  ['annual_rate', (v) => v >= 0 && v <= 100, 'Le taux doit être compris entre 0 et 100 %.'],
  ['duration_months', (v) => Number.isInteger(v) && v >= 1 && v <= 360, 'La durée doit être comprise entre 1 et 360 mois.'],
  ['tax_rate', (v) => v >= 0 && v <= 100, 'La flat tax doit être comprise entre 0 et 100 %.'],
  ['delay_months', (v) => Number.isInteger(v) && v >= 0 && v <= 120, 'Le retard doit être compris entre 0 et 120 mois.'],
]

export function fieldErrors(form: ProjectForm): Partial<Record<keyof ProjectForm, string>> {
  const errors: Partial<Record<keyof ProjectForm, string>> = {}
  for (const [field, valid, message] of LIMITS) {
    if (field === 'delay_months' && form.status !== 'delayed') continue
    const raw = String(form[field]).trim()
    if (raw !== '' && !valid(Number(raw))) errors[field] = message
  }
  return errors
}

export function toPayload(form: ProjectForm): ProjectPayload {
  const taxRate = parseFloat(form.tax_rate)
  return {
    platform: form.platform,
    project_name: form.project_name,
    invested_amount: parseFloat(form.invested_amount),
    annual_rate: parseFloat(form.annual_rate),
    duration_months: parseInt(form.duration_months),
    repayment_type: form.repayment_type,
    ...(form.repayment_type === 'in_fine' ? { interest_frequency: form.interest_frequency } : {}),
    tax_rate: Number.isNaN(taxRate) ? 30 : taxRate,
    ...(form.status === 'delayed' ? { delay_months: parseInt(form.delay_months) || 0 } : {}),
    status: form.status,
    ...(form.start_date ? { start_date: form.start_date } : {}),
    ...(form.estimated_end_date ? { estimated_end_date: form.estimated_end_date } : {}),
    ...(form.description ? { description: form.description } : {}),
    ...(form.project_url ? { project_url: form.project_url } : {}),
  }
}

const OPTIONAL_TEXT = ['start_date', 'estimated_end_date', 'description', 'project_url']

export function changedFields(form: ProjectForm, initial: ProjectForm): Schema<'CrowdfundingProjectUpdate'> {
  const next: Record<string, unknown> = toPayload(form)
  const before: Record<string, unknown> = toPayload(initial)
  const changes: Record<string, unknown> = {}
  for (const key of new Set([...Object.keys(next), ...Object.keys(before)])) {
    if (key in next && next[key] !== before[key]) changes[key] = next[key]
    if (!(key in next) && OPTIONAL_TEXT.includes(key)) changes[key] = null
  }
  return changes as Schema<'CrowdfundingProjectUpdate'>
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
  const missing = !form.platform || !form.project_name || !form.invested_amount || !form.annual_rate || !form.duration_months
  return missing || Object.keys(fieldErrors(form)).length > 0
}
