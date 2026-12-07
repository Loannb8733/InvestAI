import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { counted, formatCurrency, formatPercent } from '@/lib/utils'
import { BarChart3, Calendar, PiggyBank, RefreshCw, Shield, Trash2, TrendingUp } from 'lucide-react'
import type { Goal } from '../types'
import { priorityBadge } from './badges'
import { GoalPlanner } from './GoalPlanner'
import { strategyOf } from './scenario'

interface GoalCardProps {
  goal: Goal
  isExpanded: boolean
  isSyncing: boolean
  onToggle: () => void
  onSync: () => void
  onDelete: () => void
}

export function GoalCard({ goal, isExpanded, isSyncing, onToggle, onSync, onDelete }: GoalCardProps) {
  const quoted = `« ${goal.name} »`
  return (
    <Card elevation="raised" className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: goal.color }} />
            {goal.goal_type === 'savings' && <PiggyBank className="h-4 w-4 text-warning" />}
            {goal.name}
            {goal.goal_type === 'savings' && (
              <Badge variant="outline" className="text-[10px] px-1.5 border-warning/30 text-warning">Épargne</Badge>
            )}
            {goal.is_resilient && (
              <Badge variant="outline" className="text-[10px] px-1.5 border-warning/30 text-warning gap-0.5">
                <Shield className="h-2.5 w-2.5" />
                Résilient
              </Badge>
            )}
            {priorityBadge(goal.priority)}
            <span className="text-xs font-normal text-muted-foreground">
              {`Stratégie ${strategyOf(goal.strategy_type).adjective}`}
            </span>
          </span>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              aria-label={`Voir la projection de ${quoted}`}
              aria-expanded={isExpanded}
              onClick={onToggle}
            >
              <BarChart3 className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" aria-label={`Synchroniser ${quoted}`} onClick={onSync}>
              <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-destructive"
              aria-label={`Supprimer ${quoted}`}
              onClick={onDelete}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium">{formatCurrency(goal.current_amount, goal.currency)}</span>
            <span className="text-muted-foreground">{formatCurrency(goal.target_amount, goal.currency)}</span>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(goal.progress_percent, 100)}%`,
                backgroundColor: goal.color,
              }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <p className="text-xs text-muted-foreground">{formatPercent(goal.progress_percent, 1)}</p>
          </div>
        </div>

        <div className="flex gap-4 text-xs text-muted-foreground">
          {goal.days_remaining !== null && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {counted(goal.days_remaining, 'jour restant', 'jours restants')}
            </span>
          )}
          {goal.monthly_needed !== null && (
            <span className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              {`${formatCurrency(goal.monthly_needed, goal.currency)}/mois nécessaires sans rendement`}
            </span>
          )}
        </div>

        {isExpanded && (
          <div className="pt-2 border-t border-border/50">
            <GoalPlanner goal={goal} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
