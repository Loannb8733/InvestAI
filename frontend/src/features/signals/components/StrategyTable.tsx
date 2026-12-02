import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils'
import { percent } from '@/shared/lib/numberFormat'
import { AlertTriangle, Lightbulb, Shield, Target } from 'lucide-react'
import { usePlannedOrders, useStrategyMap } from '../queries'
import type { StrategyRow } from '../types'
import SimulationDialog from './SimulationDialog'

const PHASE_LABELS: Record<string, string> = {
  bullish: 'Mark-up', bearish: 'Markdown', top: 'Topping', bottom: 'Bottoming',
  markup: 'Mark-up', markdown: 'Markdown', topping: 'Topping', bottoming: 'Bottoming',
  accumulation: 'Accumulation', distribution: 'Distribution',
}

const PHASE_COLORS: Record<string, string> = {
  bullish: 'bg-gain/10 text-gain border-gain/30',
  bearish: 'bg-loss/10 text-loss border-loss/30',
  top: 'bg-warning/10 text-warning border-warning/30',
  bottom: 'bg-accent/10 text-accent border-accent/30',
  markup: 'bg-gain/10 text-gain border-gain/30',
  markdown: 'bg-loss/10 text-loss border-loss/30',
  topping: 'bg-warning/10 text-warning border-warning/30',
  bottoming: 'bg-accent/10 text-accent border-accent/30',
  accumulation: 'bg-warning/10 text-warning border-warning/30',
  distribution: 'bg-accent/10 text-accent border-accent/30',
}

const TONE_STYLES: Record<string, string> = {
  favorable: 'bg-gain/10 text-gain border border-gain/30',
  neutre: 'bg-gray-500/10 text-gray-700 dark:text-gray-300 border border-gray-500/30',
  défavorable: 'bg-loss/10 text-loss border border-loss/30',
}

const ALPHA_LEVELS: Record<string, string> = { high: 'élevé', medium: 'moyen', low: 'faible' }

const TONE_LABELS: Record<string, string> = {
  favorable: 'Configuration favorable',
  neutre: 'Configuration neutre',
  défavorable: 'Configuration défavorable',
}

function StrategyTableSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-4 w-80 mt-1" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-6 w-12" />
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-4 w-24 ml-auto" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function SummaryBadges({ summary }: { summary: { favorable: number; neutral: number; unfavorable: number } }) {
  return (
    <div className="flex items-center gap-2 text-sm flex-wrap">
      {summary.favorable > 0 && (
        <Badge className={TONE_STYLES.favorable}>{summary.favorable} favorable{summary.favorable > 1 ? 's' : ''}</Badge>
      )}
      {summary.unfavorable > 0 && (
        <Badge className={TONE_STYLES['défavorable']}>{summary.unfavorable} défavorable{summary.unfavorable > 1 ? 's' : ''}</Badge>
      )}
      {summary.neutral > 0 && (
        <Badge variant="secondary">{summary.neutral} neutre{summary.neutral > 1 ? 's' : ''}</Badge>
      )}
    </div>
  )
}

function StrategyLine({ row, planned, onSimulate }: { row: StrategyRow; planned: boolean; onSimulate: () => void }) {
  return (
    <tr className="border-b last:border-0 hover:bg-muted/50">
      <td className="py-3 px-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium">{row.symbol}</span>
            {row.name !== row.symbol && <span className="text-xs text-muted-foreground">{row.name}</span>}
            {row.is_resilient && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-warning/50 text-warning gap-0.5">
                <Shield className="h-3 w-3" />
                Bouclier
              </Badge>
            )}
            {planned && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Ordre planifié</Badge>}
          </div>
          <div className="text-xs text-muted-foreground">
            {formatCurrency(row.value)} · {percent(row.weight_pct, 1)}
          </div>
        </div>
      </td>
      <td className="py-3 px-3 text-center">
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-sm font-bold tabular-nums">{row.alpha_score.toFixed(0)}</span>
          <span className="text-[10px] text-muted-foreground capitalize">{ALPHA_LEVELS[row.alpha_level] ?? row.alpha_level}</span>
        </div>
      </td>
      <td className="py-3 px-3 text-center">
        <Badge variant="outline" className={PHASE_COLORS[row.regime] || 'text-gray-500'}>
          {PHASE_LABELS[row.regime] || row.regime}
        </Badge>
      </td>
      <td className="py-3 px-3 min-w-0">
        <Badge className={`text-xs ${TONE_STYLES[row.tone] || TONE_STYLES.neutre}`}>
          {TONE_LABELS[row.tone] || row.tone}
        </Badge>
        <p className="text-xs text-muted-foreground mt-1">{row.description}</p>
      </td>
      <td className="py-3 px-3 text-right">
        <Button variant="outline" size="sm" onClick={onSimulate}>
          Simuler
        </Button>
      </td>
    </tr>
  )
}

export default function StrategyTable() {
  const { data, isLoading, isError } = useStrategyMap()
  const { data: plannedOrders } = usePlannedOrders()
  const [simulationRow, setSimulationRow] = useState<StrategyRow | null>(null)

  if (isLoading) return <StrategyTableSkeleton />
  if (isError) {
    return (
      <Card className="border-warning/20">
        <CardContent className="py-6 text-center">
          <AlertTriangle className="h-8 w-8 mx-auto text-warning mb-2" />
          <p className="text-sm text-muted-foreground">Impossible de charger la lecture Alpha × Cycle</p>
        </CardContent>
      </Card>
    )
  }
  if (!data || data.rows.length === 0) return null

  const planned = new Set((plannedOrders ?? []).filter((o) => o.status === 'pending').map((o) => o.symbol))

  return (
    <>
      <Card elevation="raised">
        <CardHeader>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Lecture Alpha × Cycle
              </CardTitle>
              <CardDescription>
                Constat technique pour chaque actif détenu, en croisant le score Alpha et la phase de cycle
              </CardDescription>
            </div>
            <SummaryBadges summary={data.summary} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th scope="col" className="text-left py-2 px-3 text-xs font-medium">Actif</th>
                  <th scope="col" className="text-center py-2 px-3 text-xs font-medium">Alpha</th>
                  <th scope="col" className="text-center py-2 px-3 text-xs font-medium">Phase</th>
                  <th scope="col" className="text-left py-2 px-3 text-xs font-medium">Constat</th>
                  <th scope="col" className="text-right py-2 px-3 text-xs font-medium">
                    <span className="sr-only">Simulation</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <StrategyLine key={row.symbol} row={row} planned={planned.has(row.symbol)} onSimulate={() => setSimulationRow(row)} />
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-start gap-2 p-2 rounded bg-muted/30">
            <Lightbulb className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Le constat croise le score Alpha (configuration technique à court terme) et la phase du cycle de marché.
              Il décrit une situation : information générale, pas un conseil en investissement. « Simuler » mesure
              l'effet d'un montant que vous choisissez sur le risque du portefeuille.
            </p>
          </div>
        </CardContent>
      </Card>
      <SimulationDialog row={simulationRow} onClose={() => setSimulationRow(null)} />
    </>
  )
}
