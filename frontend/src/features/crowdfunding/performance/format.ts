import { formatPercent } from '@/lib/utils'

const withMinus = (text: string) => text.replace('-', '−')

const decimals = (value: number) =>
  Number.isInteger(value) ? 0 : Number.isInteger(Math.round(value * 100) / 10) ? 1 : 2

export const formatXirr = (n: number) => withMinus(formatPercent(n))

export const formatRate = (rate: number) => withMinus(formatPercent(rate, decimals(rate)))

export const formatGapPts = (gap: number) => {
  const abs = Math.abs(gap)
  const sign = gap >= 0 ? '+' : '−'
  const unit = abs >= 2 ? 'pts' : 'pt'
  return `${sign}${abs.toFixed(1).replace('.', ',')} ${unit}`
}

export const gapColorClass = (gap: number) =>
  gap >= 0 ? 'text-gain' : gap >= -2 ? 'text-warning' : 'text-loss'
