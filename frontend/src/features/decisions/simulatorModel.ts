import type { TemplateParams } from './types'

export type TemplateKind = TemplateParams['template']
export type Frequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly'

export const TEMPLATE_OPTIONS: { value: TemplateKind; label: string; hint: string }[] = [
  { value: 'dca', label: 'Achat périodique (DCA)', hint: 'Un budget fixe à chaque échéance, réparti entre les actifs que vous choisissez.' },
  { value: 'vca', label: 'Value averaging (VCA)', hint: 'La valeur visée de la ligne augmente d’un montant fixe ; on investit l’écart à chaque échéance.' },
  { value: 'profit_taking', label: 'Prise de profits par paliers', hint: 'Vendre une part de la quantité que vous indiquez à chaque seuil de prix que vous fixez.' },
  { value: 'rebalance', label: 'Rééquilibrage', hint: 'Revenir à l’allocation cible que vous choisissez, à partir des valeurs que vous saisissez.' },
]

export const FREQUENCY_OPTIONS: { value: Frequency; label: string }[] = [
  { value: 'weekly', label: 'Chaque semaine' },
  { value: 'biweekly', label: 'Toutes les deux semaines' },
  { value: 'monthly', label: 'Chaque mois' },
  { value: 'quarterly', label: 'Chaque trimestre' },
]

export interface Row {
  symbol: string
  a: string
  b: string
}

export interface SimulatorForm {
  template: TemplateKind
  frequency: Frequency
  periods: string
  startDate: string
  amount: string
  maxPerPeriod: string
  allowSell: boolean
  symbol: string
  quantity: string
  contribution: string
  threshold: string
  rows: Row[]
  backtestStart: string
}

export const emptyRow = (): Row => ({ symbol: '', a: '', b: '' })

export function emptyForm(today: string): SimulatorForm {
  return {
    template: 'dca',
    frequency: 'monthly',
    periods: '',
    startDate: today,
    amount: '',
    maxPerPeriod: '',
    allowSell: false,
    symbol: '',
    quantity: '',
    contribution: '',
    threshold: '',
    rows: [emptyRow()],
    backtestStart: '',
  }
}

const num = (value: string) => Number(value.replace(',', '.'))
const optional = (value: string) => (value.trim() ? num(value) : null)
const symbolOf = (value: string) => value.trim().toUpperCase()
const filled = (rows: Row[]) => rows.filter((r) => r.symbol.trim())

function cadence(form: SimulatorForm) {
  return { frequency: form.frequency, periods: num(form.periods), start_date: form.startDate }
}

export function toParams(form: SimulatorForm): TemplateParams {
  switch (form.template) {
    case 'dca':
      return {
        template: 'dca',
        assets: filled(form.rows).map((r) => ({ symbol: symbolOf(r.symbol), weight_pct: num(r.a) })),
        amount_per_period: num(form.amount),
        ...cadence(form),
      }
    case 'vca':
      return {
        template: 'vca',
        symbol: symbolOf(form.symbol),
        target_increment: num(form.amount),
        max_per_period: optional(form.maxPerPeriod),
        allow_sell: form.allowSell,
        ...cadence(form),
      }
    case 'profit_taking':
      return {
        template: 'profit_taking',
        symbol: symbolOf(form.symbol),
        quantity: num(form.quantity),
        tiers: form.rows.filter((r) => r.a.trim()).map((r) => ({ price: num(r.a), sell_pct: num(r.b) })),
      }
    case 'rebalance':
      return {
        template: 'rebalance',
        lines: filled(form.rows).map((r) => ({
          symbol: symbolOf(r.symbol),
          target_pct: num(r.a),
          current_value: optional(r.b) ?? 0,
        })),
        contribution: optional(form.contribution) ?? 0,
        threshold_pct: optional(form.threshold) ?? 0,
        ...cadence(form),
      }
  }
}

export const RETRY_LATER = 'Le serveur n’a pas répondu. Réessayez dans un instant.'

export function apiError(error: unknown): string {
  const response = (error as { response?: { status?: number; data?: { detail?: unknown } } })?.response
  if (response?.status === undefined || response.status >= 500) return RETRY_LATER
  const detail = response.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string }
    return (first.msg ?? 'Paramètres invalides').replace(/^Value error, /, '')
  }
  return 'Paramètres invalides : vérifiez les champs.'
}

export const ACTION_LABELS: Record<string, string> = {
  BUY: 'Achat',
  SELL: 'Vente',
  REVIEW: 'Revue',
  HOLD: 'CONSERVER',
  SWAP: 'ÉCHANGER',
}
