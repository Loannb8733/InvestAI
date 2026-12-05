import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { counted, formatCurrency } from '@/lib/utils'
import { percent } from '@/shared/lib/numberFormat'
import { AlertTriangle, BarChart3 } from 'lucide-react'
import { useStrategyPerformance } from '../queries'
import { ACTION_LABELS } from '../simulatorModel'
import type { StrategyPerformance } from '../types'

function pnlColor(v: number) {
  return v > 0 ? 'text-gain' : v < 0 ? 'text-loss' : 'text-muted-foreground'
}

function signed(v: number) {
  return `${v > 0 ? '+' : ''}${formatCurrency(v)}`
}

function Summary({ data }: { data: StrategyPerformance }) {
  return (
    <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
      <div className="p-2.5 rounded-md bg-muted/30">
        <p className="text-[10px] text-muted-foreground uppercase">Impact total</p>
        <p className={`text-sm font-bold tabular-nums ${pnlColor(data.total_impact_eur)}`}>{signed(data.total_impact_eur)}</p>
      </div>
      <div className="p-2.5 rounded-md bg-muted/30">
        <p className="text-[10px] text-muted-foreground uppercase">vs ne rien faire</p>
        <p className={`text-sm font-bold tabular-nums ${pnlColor(data.vs_baseline_eur)}`}>{signed(data.vs_baseline_eur)}</p>
      </div>
      <div className="p-2.5 rounded-md bg-muted/30">
        <p className="text-[10px] text-muted-foreground uppercase">Taux de suivi</p>
        <p className="text-sm font-bold tabular-nums">
          {percent(data.follow_rate_pct, 0)}
        </p>
      </div>
      <div className="p-2.5 rounded-md bg-muted/30">
        <p className="text-[10px] text-muted-foreground uppercase">Actions</p>
        <p className="text-sm font-bold tabular-nums">
          {`${counted(data.executed_count, 'exécutée', 'exécutées')} · ${counted(data.skipped_count, 'ignorée', 'ignorées')} · ${data.pending_count} en attente`}
        </p>
      </div>
    </div>
  )
}

function Lines({ lines }: { lines: StrategyPerformance['lines'] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b">
            <th scope="col" className="text-left p-2 text-xs font-medium">Actif</th>
            <th scope="col" className="text-center p-2 text-xs font-medium">Action</th>
            <th scope="col" className="text-right p-2 text-xs font-medium">Montant</th>
            <th scope="col" className="text-right p-2 text-xs font-medium">Prix d’exécution → actuel</th>
            <th scope="col" className="text-right p-2 text-xs font-medium">P&amp;L / Impact</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.action_id} className="border-b last:border-b-0">
              <td className="p-2">
                <span className="font-medium">{line.symbol}</span>
                <span className="text-[10px] text-muted-foreground ml-1.5">
                  {new Date(line.executed_at).toLocaleDateString('fr-FR')}
                </span>
              </td>
              <td className="p-2 text-center">
                <Badge variant="outline" className={`text-xs ${line.direction === 'buy' ? 'border-gain/30 text-gain' : 'border-loss/30 text-loss'}`}>
                  {ACTION_LABELS[line.action] ?? line.action}
                </Badge>
              </td>
              <td className="p-2 text-right font-mono tabular-nums">{formatCurrency(line.amount_eur)}</td>
              <td className="p-2 text-right font-mono tabular-nums text-xs text-muted-foreground">
                {formatCurrency(line.price_at_execution)} → {formatCurrency(line.current_price)}
              </td>
              <td className={`p-2 text-right font-mono tabular-nums font-medium ${pnlColor(line.pnl_eur)}`}>
                {signed(line.pnl_eur)}
                <span className="text-[10px] font-normal text-muted-foreground ml-1">
                  ({percent(line.pnl_pct, 2, true)})
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function StrategyPerformancePanel({ strategyId }: { strategyId: string }) {
  const { data, isLoading, isError } = useStrategyPerformance(strategyId)

  if (isLoading) {
    return (
      <div className="mt-4 pt-4 border-t space-y-2">
        <Skeleton className="h-4 w-40" />
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="mt-4 pt-4 border-t flex items-center gap-2 text-xs text-muted-foreground">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        Performance indisponible pour cette stratégie.
      </div>
    )
  }

  return (
    <div className="mt-4 pt-4 border-t space-y-3">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
        <BarChart3 className="h-3.5 w-3.5" />
        Performance (P&amp;L)
      </p>
      <Summary data={data} />
      {data.lines.length > 0 && <Lines lines={data.lines} />}
      {data.lines.length === 0 && data.non_evaluable.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Aucune action exécutée pour l'instant — la performance sera mesurée dès la première exécution.
        </p>
      )}
      {data.non_evaluable.length > 0 && (
        <div className="space-y-1">
          {data.non_evaluable.map((ne) => (
            <p key={ne.action_id} className="text-[11px] text-muted-foreground flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              {ne.symbol ? `${ne.symbol} — ` : ''}{ACTION_LABELS[ne.action] ?? ne.action} : {ne.reason}
            </p>
          ))}
        </div>
      )}
      {data.lines.some((l) => l.direction === 'sell') && data.sell_note && (
        <p className="text-[10px] text-muted-foreground leading-relaxed">{data.sell_note}</p>
      )}
    </div>
  )
}
