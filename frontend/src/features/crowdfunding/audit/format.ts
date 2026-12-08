import { formatCurrency } from '@/lib/utils'

const PERCENT = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 2 })

export const pct = (value: number | null | undefined) => (value == null ? '—' : PERCENT.format(value / 100))

export const euros = (value: number | null | undefined) => formatCurrency(value, 'EUR', { maximumFractionDigits: 0 })

export const auditDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

export function provenance(source: string | null | undefined) {
  if (!source) return null
  return source === 'statique' ? 'analyse statique (sans IA)' : `analyse IA (${source})`
}

export const auditTitle = (name: string | null) => name || 'Projet sans nom'
