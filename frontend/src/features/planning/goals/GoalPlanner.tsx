import { useId, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'
import { useGoalProjection } from '../queries'
import type { Goal } from '../types'
import { ProjectionChart } from './ProjectionChart'
import { ScenarioCard } from './ScenarioCard'
import { money, parseEffort } from './scenario'
import { currencySymbol } from '@/lib/utils'

const DEBOUNCE_MS = 400

export function GoalPlanner({ goal }: { goal: Goal }) {
  const fieldId = useId()
  const [raw, setRaw] = useState('')
  const { value: effort, invalid } = parseEffort(raw)
  const requested = useDebouncedValue(effort ?? 0, DEBOUNCE_MS)
  const projection = useGoalProjection(goal.id, requested)
  const suggested = projection.data?.rmc_with_returns

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={fieldId} className="text-xs text-muted-foreground">
          {`Ton effort mensuel (${currencySymbol(goal.currency)})`}
        </Label>
        <Input
          id={fieldId}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={raw}
          onChange={(event) => setRaw(event.target.value)}
          placeholder="Ex. : 500"
          className="max-w-48"
        />
        {invalid && (
          <p role="alert" className="text-xs text-destructive">
            Montant invalide : indique un effort positif.
          </p>
        )}
        {suggested !== undefined && suggested > 0 && (
          <p className="text-xs text-muted-foreground">{`Effort suggéré : ${money(suggested, goal.currency)}/mois`}</p>
        )}
      </div>
      {!invalid && <ScenarioCard goal={goal} effort={effort} />}
      <ProjectionChart projection={projection} effort={requested} color={goal.color} currency={goal.currency} />
    </div>
  )
}
