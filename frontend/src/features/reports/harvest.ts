import type { HarvestRow, TaxLossOpportunity, TaxSummary } from './types'

export function harvestRows(opportunities: TaxLossOpportunity[], taxSummary: TaxSummary | undefined) {
  const cryptoOps = opportunities.filter((op) => op.asset_type === 'crypto')
  const titresOps = opportunities.filter((op) => op.asset_type !== 'crypto')

  const netPlusValueYtd = taxSummary ? Math.max(0, taxSummary.net_plus_value) : null
  let remainingPv = netPlusValueYtd ?? 0
  const cryptoRows: HarvestRow[] = cryptoOps.map((op) => {
    if (netPlusValueYtd === null) return { ...op, displayedSaving: null }
    const loss = Math.abs(op.unrealized_loss)
    const offsettable = Math.min(loss, remainingPv)
    remainingPv -= offsettable
    return { ...op, displayedSaving: Math.round(offsettable * 0.3 * 100) / 100 }
  })

  const titresRows: HarvestRow[] = titresOps.map((op) => ({
    ...op,
    displayedSaving: op.potential_tax_saving,
  }))

  const cryptoSaving = cryptoRows.reduce((sum, r) => sum + (r.displayedSaving ?? 0), 0)
  const titresSaving = titresRows.reduce((sum, r) => sum + (r.displayedSaving ?? 0), 0)

  return {
    hasCrypto: cryptoOps.length > 0,
    netPlusValueYtd,
    cryptoRows,
    titresRows,
    totalSaving: cryptoSaving + titresSaving,
  }
}
