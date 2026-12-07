import { formatPercent } from '@/lib/utils'

export const DEFAULT_INFLATION = 2.0

export const INFLATION_BY_CURRENCY: Record<string, { rate: number; region: string }> = {
  EUR: { rate: 2.0, region: 'zone euro' },
  USD: { rate: 2.5, region: 'États-Unis' },
  GBP: { rate: 2.0, region: 'Royaume-Uni' },
  CHF: { rate: 0.5, region: 'Suisse' },
  JPY: { rate: 1.0, region: 'Japon' },
  CAD: { rate: 2.0, region: 'Canada' },
  AUD: { rate: 2.5, region: 'Australie' },
}

export const formatRate = (rate: number) => formatPercent(rate, 1)

export function suggestedInflationHint(currency: string): string {
  const info = INFLATION_BY_CURRENCY[currency]
  if (!info) return `Pas de taux connu pour ${currency} : ${formatRate(DEFAULT_INFLATION)} par défaut`
  return `Taux suggéré pour ${currency} : ${formatRate(info.rate)} (${info.region})`
}
