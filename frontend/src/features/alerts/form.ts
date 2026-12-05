import { isAutoCondition, isPortfolioCondition } from './conditions'
import type { ConditionInfo, AlertCreate } from './types'

export interface AlertForm {
  asset_id: string
  name: string
  condition: string
  threshold: string
  currency: string
  notify_email: boolean
  notify_in_app: boolean
}

export const EMPTY_FORM: AlertForm = {
  asset_id: '',
  name: '',
  condition: '',
  threshold: '',
  currency: 'EUR',
  notify_email: true,
  notify_in_app: true,
}

export function formProblem(form: AlertForm, conditions: ConditionInfo[] | undefined): string | null {
  const portfolio = isPortfolioCondition(conditions, form.condition)
  if (!form.name || !form.condition || (!portfolio && !form.asset_id)) return 'Veuillez remplir tous les champs obligatoires'
  if (!isAutoCondition(form.condition) && !form.threshold) return 'Veuillez remplir le seuil'
  return null
}

export function toAlertCreate(form: AlertForm, conditions: ConditionInfo[] | undefined): AlertCreate {
  const auto = isAutoCondition(form.condition)
  return {
    asset_id: isPortfolioCondition(conditions, form.condition) ? null : form.asset_id,
    name: form.name,
    condition: form.condition as AlertCreate['condition'],
    threshold: auto ? 0 : parseFloat(form.threshold),
    currency: form.currency,
    notify_email: form.notify_email,
    notify_in_app: form.notify_in_app,
  }
}
