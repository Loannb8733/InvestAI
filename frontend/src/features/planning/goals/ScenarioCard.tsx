import type { Goal } from '../types'
import { scenarioSentence } from './scenario'

export function ScenarioCard({ goal, effort }: { goal: Goal; effort: number | null }) {
  return (
    <div className="rounded-lg border border-border/50 bg-muted/30 p-3 space-y-1">
      <p className="text-xs font-medium text-muted-foreground">Ton scénario</p>
      <p className="text-sm">{scenarioSentence(goal, effort)}</p>
    </div>
  )
}
