import { formatCurrency } from '@/lib/utils'

export const PERIOD_OPTIONS = [
  { label: '24h', value: 1 },
  { label: '7j', value: 7 },
  { label: '30j', value: 30 },
  { label: '90j', value: 90 },
  { label: '1an', value: 365 },
  { label: 'Tout', value: 0 },
]

export const TRANSACTION_LABELS: Record<string, string> = {
  buy: 'Achat',
  sell: 'Vente',
  transfer_in: 'Transfert entrant',
  transfer_out: 'Transfert sortant',
  staking_reward: 'Reward',
  airdrop: 'Airdrop',
  conversion_in: 'Conversion entrante',
  conversion_out: 'Conversion sortante',
  staking: 'Staking',
  unstaking: 'Unstaking',
}

export const EVENT_LABELS: Record<string, string> = {
  dividend: 'Dividende',
  rent: 'Loyer',
  interest: 'Intérêt',
  payment_due: 'Échéance',
  rebalance: 'Rééquilibrage',
  tax_deadline: 'Impôts',
  reminder: 'Rappel',
  other: 'Autre',
}

export const MASK = '••••••'

export function periodLabel(period: number) {
  if (period === 0) return 'Depuis le début'
  if (period === 1) return '24h'
  return period === 365 ? '1 an' : `${period}j`
}

export function indexPeriodLabel(period: number) {
  if (period === 0) return 'Tout'
  if (period === 1) return '24h'
  return period === 365 ? '1an' : `${period}j`
}

export function chartPeriodLabel(period: number) {
  if (period === 0) return 'Tout'
  return period === 365 ? '1an' : `${period}j`
}

export const isOutflow = (transactionType: string) => transactionType.includes('sell') || transactionType.includes('out')

export type Money = (value: number) => string

export const moneyFormatter =
  (privacyMode: boolean, currency: string): Money =>
  (value) =>
    privacyMode ? MASK : formatCurrency(value, currency)
