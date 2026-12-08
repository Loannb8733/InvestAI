import { formatCurrency, formatPercent } from '@/lib/utils'

export const INSIGHTS_CURRENCY = 'EUR'

export const money = (value: number | null | undefined) => formatCurrency(value, INSIGHTS_CURRENCY)

export const axisMoney = (value: number | string) => formatCurrency(Number(value), INSIGHTS_CURRENCY, { maximumFractionDigits: 0 })

export const signedPercent = (value: number, digits = 2) => `${value >= 0 ? '+' : ''}${formatPercent(value, digits)}`

const monthDate = (month: string) => {
  const [year, index] = month.split('-').map(Number)
  return new Date(year, index - 1, 1)
}

const formatMonth = (month: string, style: 'short' | 'long') => {
  const date = monthDate(month)
  if (Number.isNaN(date.getTime())) return month
  return new Intl.DateTimeFormat('fr-FR', { month: style, year: 'numeric' }).format(date)
}

export const monthLabel = (month: string) => formatMonth(month, 'short')

export const monthName = (month: string) => formatMonth(month, 'long')

export const ratePercent = (rate: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 }).format(rate)
