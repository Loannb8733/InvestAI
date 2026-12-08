import type { Schema } from '@/shared/api/client'
import type { CrowdfundingProject, PaymentType } from '../types'

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  interest: 'Intérêts',
  capital: 'Capital',
  both: 'Intérêts + Capital',
}

export interface RepaymentForm {
  payment_date: string
  interest_amount: string
  capital_amount: string
  tax_amount: string
  notes: string
}

export const emptyRepaymentForm: RepaymentForm = {
  payment_date: new Date().toISOString().split('T')[0],
  interest_amount: '',
  capital_amount: '',
  tax_amount: '',
  notes: '',
}

export function repaymentAmounts(form: RepaymentForm) {
  const interest = parseFloat(form.interest_amount) || 0
  const capital = parseFloat(form.capital_amount) || 0
  const tax = parseFloat(form.tax_amount) || 0
  return { interest, capital, tax, gross: interest + capital }
}

export function remainingCapital(project: CrowdfundingProject | undefined, capital: number) {
  const totalCapitalPaid = (project?.repayments ?? []).reduce((s, r) => s + (r.capital_amount ?? 0), 0)
  const invested = project?.invested_amount ?? 0
  return Math.max(0, invested - totalCapitalPaid - capital)
}

export function toRepaymentPayload(form: RepaymentForm): Schema<'RepaymentCreate'> | null {
  const { interest, capital, tax, gross } = repaymentAmounts(form)
  if (gross <= 0) return null
  const paymentType: PaymentType = interest > 0 && capital > 0 ? 'both' : capital > 0 ? 'capital' : 'interest'
  return {
    payment_date: form.payment_date,
    amount: gross,
    payment_type: paymentType,
    interest_amount: interest || undefined,
    capital_amount: capital || undefined,
    tax_amount: tax || undefined,
    notes: form.notes || undefined,
  }
}
