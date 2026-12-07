import { useMemo } from 'react'
import { formatCurrency } from '@/lib/utils'
import { PERIOD_NARRATIVE } from './labels'
import type { AllocationSlice, AttentionItem, Change, HomeAudit, HomeCrowdfunding, HomeMetrics } from './types'

const DAY_MS = 86_400_000

function periodChange(metrics: HomeMetrics | undefined, period: number): Change {
  if (!metrics) return { amount: 0, percent: 0 }
  if (period === 1) return { amount: metrics.daily_change, percent: metrics.daily_change_percent }
  return { amount: metrics.period_change ?? 0, percent: metrics.period_change_percent ?? 0 }
}

function narrate(metrics: HomeMetrics | undefined, change: Change, period: number, cfValue: number) {
  if (!metrics) return ''
  const when = PERIOD_NARRATIVE[period] ?? 'Sur la période'
  const verb = change.amount >= 0 ? 'progressé' : 'reculé'
  const amount = formatCurrency(Math.abs(change.amount))
  const pct = `${Math.abs(change.percent).toFixed(2)} %`
  const scope = cfValue > 0 ? 'ta poche marchés a' : 'ton patrimoine a'
  return `${when}, ${scope} ${verb} de ${amount} (${pct}).`
}

function mergeAllocation(allocation: AllocationSlice[], cfValue: number) {
  if (cfValue <= 0) return allocation
  const totalAll = allocation.reduce((sum, slice) => sum + slice.value, 0) + cfValue
  const share = (value: number) => (totalAll > 0 ? (value / totalAll) * 100 : 0)
  return [
    ...allocation.map((slice) => ({ ...slice, percentage: share(slice.value) })),
    { type: 'crowdfunding', value: cfValue, percentage: share(cfValue) },
  ]
}

function attention(metrics: HomeMetrics | undefined, audits: HomeAudit[] | undefined): AttentionItem[] {
  const items: AttentionItem[] = []
  const flagged = (audits ?? []).filter((audit) => (audit.red_flags ?? []).length > 0)
  if (flagged.length > 0) {
    const latest = flagged[0]
    items.push({ type: 'redflag', title: `Red flag : ${latest.project_name || 'Audit'}`, detail: (latest.red_flags ?? [])[0] })
  }
  for (const alert of (metrics?.active_alerts ?? []).slice(0, 2)) {
    items.push({ type: 'alert', title: alert.name, detail: `${alert.symbol ?? ''} — ${alert.condition} ${alert.threshold}` })
  }
  const now = new Date()
  const week = new Date(now.getTime() + 7 * DAY_MS)
  const upcoming = (metrics?.upcoming_events ?? []).filter((event) => {
    const date = new Date(event.event_date)
    return date >= now && date <= week
  })
  for (const event of upcoming.slice(0, 1)) {
    items.push({ type: 'event', title: event.title, detail: new Date(event.event_date).toLocaleDateString('fr-FR') })
  }
  return items.slice(0, 3)
}

export function useHomeFigures(
  metrics: HomeMetrics | undefined,
  crowdfunding: HomeCrowdfunding | undefined,
  audits: HomeAudit[] | undefined,
  period: number,
) {
  const attentionItems = useMemo(() => attention(metrics, audits), [metrics, audits])
  const figures = useMemo(() => {
    const cfValue = crowdfunding?.capital_outstanding ?? crowdfunding?.total_invested ?? 0
    const change = periodChange(metrics, period)
    const cfInterest = crowdfunding?.total_interest_received ?? 0
    const cfDefaultLoss = crowdfunding?.defaulted_outstanding ?? 0
    return {
      cfValue,
      change,
      netWorth: (metrics?.total_value ?? 0) + cfValue,
      totalInvested: (metrics?.total_invested ?? 0) + (crowdfunding?.total_invested ?? 0),
      narrative: narrate(metrics, change, period, cfValue),
      pnl: (metrics?.advanced_metrics?.pnl_breakdown?.net_pnl ?? 0) + cfInterest - cfDefaultLoss,
      cryptoCagr: metrics?.advanced_metrics?.roi_annualized ?? null,
      cfContractualRate: crowdfunding?.weighted_average_rate ?? null,
      allocation: mergeAllocation(metrics?.allocation ?? [], cfValue),
    }
  }, [metrics, crowdfunding, period])
  return { ...figures, attentionItems }
}
