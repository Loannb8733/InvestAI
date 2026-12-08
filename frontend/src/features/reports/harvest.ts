import type { HarvestRow, TaxLossOpportunity, TaxSummaryWithRates } from './types'

export const SERVER_FLAT_RATE = 0.3

const cents = (value: number) => Math.round(value * 100) / 100

export function harvestRows(opportunities: TaxLossOpportunity[], taxSummary: TaxSummaryWithRates | undefined) {
  const cryptoOps = opportunities.filter((op) => op.asset_type === 'crypto')
  const titresOps = opportunities.filter((op) => op.asset_type !== 'crypto')
  const rate = taxSummary?.pfu_rate ?? null

  const netPlusValueYtd = taxSummary ? Math.max(0, taxSummary.net_plus_value) : null
  let remainingPv = netPlusValueYtd ?? 0
  const cryptoRows: HarvestRow[] = cryptoOps.map((op) => {
    if (netPlusValueYtd === null || rate === null) return { ...op, displayedSaving: null }
    const loss = Math.abs(op.unrealized_loss)
    const offsettable = Math.min(loss, remainingPv)
    remainingPv -= offsettable
    return { ...op, displayedSaving: cents(offsettable * rate) }
  })

  const titresRows: HarvestRow[] = titresOps.map((op) => ({
    ...op,
    displayedSaving: rate === null ? op.potential_tax_saving : cents((op.potential_tax_saving / SERVER_FLAT_RATE) * rate),
  }))

  const cryptoSaving = cryptoRows.reduce((sum, r) => sum + (r.displayedSaving ?? 0), 0)
  const titresSaving = titresRows.reduce((sum, r) => sum + (r.displayedSaving ?? 0), 0)

  return {
    hasCrypto: cryptoOps.length > 0,
    netPlusValueYtd,
    rate,
    cryptoRows,
    titresRows,
    totalSaving: cryptoSaving + titresSaving,
  }
}
