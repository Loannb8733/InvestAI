import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Archive, CalendarClock, ChevronDown, ChevronUp, History, RefreshCw, Shield, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import type { ActionDecision, Strategy } from '../types'
import StrategyActionRow from './StrategyActionRow'
import StrategyPerformancePanel from './StrategyPerformancePanel'

const STATUS_BADGE: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  PROPOSED: { label: 'Non traitée', variant: 'secondary' },
  ACTIVE: { label: 'Active', variant: 'default' },
  PAUSED: { label: 'En pause', variant: 'outline' },
  COMPLETED: { label: 'Terminée', variant: 'secondary' },
  REJECTED: { label: 'Rejetée', variant: 'destructive' },
}

function strategyIcon(params: Record<string, unknown>) {
  const type = String(params?.template ?? params?.type ?? '')
  if (type.includes('defensive') || type.includes('observation')) return Shield
  if (type.includes('profit')) return TrendingDown
  if (type.includes('rebalance')) return RefreshCw
  if (type === 'dca' || type === 'vca') return CalendarClock
  return TrendingUp
}

export interface StrategyHandlers {
  onReject: (id: string) => void
  onDelete: (id: string) => void
  onDecide: (actionId: string, status: ActionDecision) => void
  onUpdateAmount: (actionId: string, amount: number) => void
}

function StrategyHeader({ strategy, expanded, onToggle, onReject, onDelete }: { strategy: Strategy; expanded: boolean; onToggle: () => void } & Pick<StrategyHandlers, 'onReject' | 'onDelete'>) {
  const Icon = strategyIcon(strategy.params)
  const statusBadge = STATUS_BADGE[strategy.status] || STATUS_BADGE.ACTIVE
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <CardTitle className="text-base">{strategy.name}</CardTitle>
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
            {strategy.source === 'AI' && (
              <Badge variant="outline" className="text-xs">
                <History className="h-3 w-3 mr-1" />
                Ancienne suggestion
              </Badge>
            )}
          </div>
          {strategy.rule_summary && <p className="text-sm text-muted-foreground mt-1">{strategy.rule_summary}</p>}
          {strategy.description && strategy.description !== strategy.rule_summary && (
            <p className="text-sm text-muted-foreground mt-1">{strategy.description}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {strategy.status === 'PROPOSED' && (
          <Button size="sm" variant="outline" onClick={() => onReject(strategy.id)} aria-label={`Archiver la stratégie ${strategy.name}`}>
            <Archive className="h-4 w-4 mr-1" />
            Archiver
          </Button>
        )}
        {strategy.source === 'USER' && (
          <Button size="sm" variant="ghost" onClick={() => onDelete(strategy.id)} aria-label={`Supprimer la stratégie ${strategy.name}`}>
            <Trash2 className="h-4 w-4 text-muted-foreground" />
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={`${expanded ? 'Replier' : 'Déplier'} le détail de ${strategy.name}`}
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  )
}

export default function StrategyCard({ strategy, ...handlers }: { strategy: Strategy } & StrategyHandlers) {
  const [expanded, setExpanded] = useState(false)
  const actions = strategy.actions ?? []
  const pendingCount = actions.filter((a) => a.status === 'PENDING').length

  return (
    <Card elevation="raised">
      <CardHeader className="pb-3">
        <StrategyHeader strategy={strategy} expanded={expanded} onToggle={() => setExpanded(!expanded)} {...handlers} />
      </CardHeader>

      {expanded && actions.length === 0 && (
        <CardContent className="pt-0">
          <p className="text-sm text-muted-foreground">Aucune action dans cette stratégie.</p>
        </CardContent>
      )}

      {expanded && actions.length > 0 && (
        <CardContent className="pt-0">
          {strategy.source === 'AI' && (
            <p className="mb-4 text-xs text-muted-foreground">
              Suggestion générée automatiquement par une version précédente d’InvestAI, conservée pour l’historique.
              Elle n’est plus mise à jour et ne constitue pas un conseil en investissement.
            </p>
          )}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Actions ({pendingCount} en attente)
            </p>
            {actions.map((action) => (
              <StrategyActionRow key={action.id} action={action} onDecide={handlers.onDecide} onUpdateAmount={handlers.onUpdateAmount} />
            ))}
          </div>
          {actions.some((a) => a.status === 'EXECUTED') && <StrategyPerformancePanel strategyId={strategy.id} />}
        </CardContent>
      )}
    </Card>
  )
}
