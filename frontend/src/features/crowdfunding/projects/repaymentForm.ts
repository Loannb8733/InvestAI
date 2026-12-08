import type { Schema } from '@/shared/api/client'
import type { CrowdfundingProject, PaymentType } from '../types'
import { localToday } from './format'

type Repayment = NonNullable<CrowdfundingProject['repayments']>[number]

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  interest: 'Intérêts',
  capital: 'Capital',
  both: 'Intérêts + capital',
  referral: 'Parrainage',
}

export const paymentTypeLabel = (type: string) => PAYMENT_TYPE_LABELS[type] ?? 'Autre versement'

export const NEGATIVE_AMOUNTS = 'Les montants ne peuvent pas être négatifs.'

export interface RepaymentForm {
  payment_date: string
  interest_amount: string
  capital_amount: string
  tax_amount: string
  notes: string
}

export function newRepaymentForm(): RepaymentForm {
  return { payment_date: localToday(), interest_amount: '', capital_amount: '', tax_amount: '', notes: '' }
}

export function repaymentAmounts(form: RepaymentForm) {
  const interest = parseFloat(form.interest_amount) || 0
  const capital = parseFloat(form.capital_amount) || 0
  const tax = parseFloat(form.tax_amount) || 0
  return { interest, capital, tax, gross: interest + capital, negative: interest < 0 || capital < 0 || tax < 0 }
}

export function splitRepayments(repayments: Repayment[]) {
  let interest = 0
  let capital = 0
  const unsplit: Repayment[] = []
  for (const r of repayments) {
    if (r.payment_type === 'interest') interest += Number(r.interest_amount ?? r.amount)
    else if (r.payment_type === 'capital') capital += Number(r.capital_amount ?? r.amount)
    else if (r.payment_type !== 'both') continue
    else if (r.interest_amount == null && r.capital_amount == null) unsplit.push(r)
    else {
      interest += Number(r.interest_amount ?? 0)
      capital += Number(r.capital_amount ?? 0)
    }
  }
  return { interest, capital, unsplit }
}

export function remainingCapital(project: CrowdfundingProject | undefined, capital: number) {
  const paid = splitRepayments(project?.repayments ?? []).capital
  return Math.max(0, (project?.invested_amount ?? 0) - paid - capital)
}

export function paymentType(interest: number, capital: number): PaymentType {
  if (interest > 0 && capital > 0) return 'both'
  return capital > 0 ? 'capital' : 'interest'
}

export function toRepaymentPayload(form: RepaymentForm): Schema<'RepaymentCreate'> | null {
  const { interest, capital, tax, gross, negative } = repaymentAmounts(form)
  if (gross <= 0 || negative) return null
  return {
    payment_date: form.payment_date,
    amount: gross,
    payment_type: paymentType(interest, capital),
    interest_amount: interest || undefined,
    capital_amount: capital || undefined,
    tax_amount: tax || undefined,
    notes: form.notes || undefined,
  }
}
