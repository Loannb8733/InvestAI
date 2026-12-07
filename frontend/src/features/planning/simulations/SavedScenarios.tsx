import { Bookmark, Loader2, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import QueryErrorState from '@/components/ui/query-error-state'
import { formatScenarioDate, SCENARIO_KIND_META, scenarioKindOf } from '../scenarios'
import type { SavedScenario, ScenarioKind } from '../types'

interface Props {
  scenarios: SavedScenario[]
  isLoading: boolean
  error: Error | null
  refetch: () => unknown
  selectedIds: string[]
  firstSelectedKind: ScenarioKind | null
  toggle: (id: string) => void
  onDelete: (scenario: SavedScenario) => void
}

function ScenarioRow({ sim, selectedIds, firstSelectedKind, toggle, onDelete }: Omit<Props, 'scenarios' | 'isLoading' | 'error' | 'refetch'> & { sim: SavedScenario }) {
  const kind = scenarioKindOf(sim)
  const meta = SCENARIO_KIND_META[kind]
  const isSelected = selectedIds.includes(sim.id)
  const selectionDisabled =
    !isSelected && (selectedIds.length >= 2 || (firstSelectedKind !== null && firstSelectedKind !== kind))
  return (
    <div
      className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${
        isSelected ? 'border-accent/40 bg-accent/5' : 'border-border'
      }`}
    >
      <Checkbox
        checked={isSelected}
        disabled={selectionDisabled}
        onCheckedChange={() => toggle(sim.id)}
        aria-label={`Comparer « ${sim.name} »`}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{sim.name}</p>
        <p className="text-xs text-muted-foreground">Enregistré le {formatScenarioDate(sim.created_at)}</p>
      </div>
      <Badge variant={meta.badge}>{meta.label}</Badge>
      <Button variant="ghost" size="icon" onClick={() => onDelete(sim)} aria-label={`Supprimer « ${sim.name} »`}>
        <Trash2 className="h-4 w-4 text-muted-foreground" />
      </Button>
    </div>
  )
}

function ScenarioListBody({ scenarios, isLoading, error, refetch, ...rows }: Props) {
  if (error) {
    return (
      <QueryErrorState
        onRetry={refetch}
        title="Impossible de charger les scénarios"
        description="Tes scénarios n’ont pas pu être chargés. Réessaie dans un instant."
      />
    )
  }
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Chargement des scénarios…
      </div>
    )
  }
  if (scenarios.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        Aucun scénario enregistré pour le moment. Lance un calcul puis clique sur
        «&nbsp;Sauvegarder ce scénario&nbsp;».
      </div>
    )
  }
  return (
    <div className="space-y-2">
      {scenarios.map((sim) => (
        <ScenarioRow key={sim.id} sim={sim} {...rows} />
      ))}
      {rows.selectedIds.length === 1 && (
        <p className="pt-1 text-xs text-muted-foreground">
          Sélectionne un second scénario{' '}
          {rows.firstSelectedKind ? `de type ${SCENARIO_KIND_META[rows.firstSelectedKind].label} ` : ''}
          pour lancer la comparaison.
        </p>
      )}
    </div>
  )
}

export default function SavedScenarios(props: Props) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-accent" />
          Scénarios enregistrés
        </CardTitle>
        <CardDescription>
          Sauvegarde tes calculs pour les retrouver plus tard, puis sélectionne 2 scénarios du
          même type pour les comparer côte à côte.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScenarioListBody {...props} />
      </CardContent>
    </Card>
  )
}
