import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { BarChart3, Calendar, PiggyBank, RefreshCw, Shield, Trash2, TrendingUp } from 'lucide-react'
import type { Goal } from '../types'
import { priorityBadge, strategyLabel } from './badges'
import { ProjectionChart } from './ProjectionChart'
import { ScenarioCard } from './ScenarioCard'

interface GoalCardProps {
  goal: Goal
  isExpanded: boolean
  isSyncing: boolean
  onToggle: () => void
  onSync: () => void
  onDelete: () => void
}

export function GoalCard({ goal, isExpanded, isSyncing, onToggle, onSync, onDelete }: GoalCardProps) {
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
              {strategyLabel(goal.strategy_type)}
            </span>
          </span>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onToggle}>
              <BarChart3 className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onSync}>
              <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} />
            </Button>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive" onClick={onDelete}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium">{formatCurrency(goal.current_amount)}</span>
            <span className="text-muted-foreground">{formatCurrency(goal.target_amount)}</span>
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
            <p className="text-xs text-muted-foreground">{goal.progress_percent}%</p>
          </div>
        </div>

        <div className="flex gap-4 text-xs text-muted-foreground">
          {goal.days_remaining !== null && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {goal.days_remaining}j restants
            </span>
          )}
          {goal.monthly_needed !== null && (
            <span className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              {formatCurrency(goal.monthly_needed)}/mois nécessaire
            </span>
          )}
        </div>

        {isExpanded && (
          <div className="pt-2 border-t border-border/50 space-y-4">
            <ScenarioCard goal={goal} />
            <ProjectionChart goalId={goal.id} color={goal.color} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
