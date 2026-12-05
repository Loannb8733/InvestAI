import { Landmark } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import StatCard from '@/components/ui/stat-card'
import { formatCurrency } from '@/lib/utils'
import { formatCount, unconvertedNote } from '../format'
import type { CalendarSummary } from '../types'

const formatEur = (n: number) => formatCurrency(n)

export default function CalendarSummaryCards({ summary }: { summary: CalendarSummary }) {
  const unconverted = summary.unconverted_currencies ?? []
  const projected = summary.projected_income_this_month ?? 0
  return (
    <>
      <SpotlightGroup className="grid gap-4 md:grid-cols-4">
        <StatCard className="spot-card" label="Événements à venir" value={summary.upcoming_events} format={formatCount} />
        <StatCard className="spot-card" label="Ce mois-ci" value={summary.events_this_month} format={formatCount} />
        <StatCard className="spot-card" label="Revenus attendus (12 mois)" value={summary.total_expected_income} format={formatEur} />
        <StatCard className="spot-card" label="Complétés" value={summary.completed_events} format={formatCount} />
      </SpotlightGroup>
      {unconverted.length > 0 && <p className="text-xs text-muted-foreground">{unconvertedNote(unconverted)}</p>}
      {projected > 0 && (
        <Card elevation="raised" className="border-gain/30 bg-gain/5">
          <CardContent className="py-3 flex items-center justify-between">
            <span className="text-sm font-medium text-gain flex items-center gap-2">
              <Landmark className="h-4 w-4" />
              Total revenus projetés ce mois
            </span>
            <span className="text-lg font-bold text-gain">+{formatCurrency(projected)}</span>
          </CardContent>
        </Card>
      )}
    </>
  )
}
