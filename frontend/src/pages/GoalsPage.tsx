import { useState } from 'react'
import { PageSkeleton } from '@/components/ui/page-skeleton'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/empty-state'
import QueryErrorState from '@/components/ui/query-error-state'
import { Plus, Target } from 'lucide-react'
import { RETRY_LATER } from '@/features/planning/notify'
import { useGoals } from '@/features/planning/queries'
import type { Goal } from '@/features/planning/types'
import { useDeleteGoal, useSyncGoal } from '@/features/planning/goalMutations'
import { useGoalForm } from '@/features/planning/goals/useGoalForm'
import { GoalFormDialog } from '@/features/planning/goals/GoalFormDialog'
import { GoalCard } from '@/features/planning/goals/GoalCard'
import { ReachedGoals } from '@/features/planning/goals/ReachedGoals'
import { DeleteGoalDialog } from '@/features/planning/goals/DeleteGoalDialog'

export default function GoalsPage() {
  const [showAdd, setShowAdd] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null)
  const [expandedGoal, setExpandedGoal] = useState<string | null>(null)
  const { data: goals = [], isLoading, isError: goalsError, refetch: refetchGoals } = useGoals()
  const form = useGoalForm(() => setShowAdd(false))
  const { sync, syncing } = useSyncGoal()
  const deleteMutation = useDeleteGoal()

  const activeGoals = goals.filter((g) => g.status === 'active')
  const reachedGoals = goals.filter((g) => g.status === 'reached')

  if (isLoading) {
    return (
      <PageSkeleton
        titre="Objectifs"
        description="Objectifs financiers avec projections intelligentes"
        niveauTitre={2}
        forme="cartes"
        action
      />
    )
  }

  if (goalsError) {
    return (
      <QueryErrorState
        onRetry={refetchGoals}
        title="Impossible de charger tes objectifs"
        description={RETRY_LATER}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-serif font-medium">Objectifs</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Objectifs financiers avec projections intelligentes
          </p>
        </div>
        <GoalFormDialog open={showAdd} onOpenChange={setShowAdd} form={form} />
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Ton parcours commence ici"
          description="Fixe un premier objectif — une maison, une retraite, un coussin de sécurité — et suis chaque pas qui t'en rapproche."
          action={
            <Button onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Créer mon premier objectif
            </Button>
          }
        />
      ) : (
        <>
          {activeGoals.length > 0 && (
            <div className="space-y-4">
              {activeGoals.map((goal) => {
                const isExpanded = expandedGoal === goal.id
                return (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    isExpanded={isExpanded}
                    isSyncing={syncing.has(goal.id)}
                    onToggle={() => setExpandedGoal(isExpanded ? null : goal.id)}
                    onSync={() => sync(goal.id)}
                    onDelete={() => setDeleteTarget(goal)}
                  />
                )
              })}
            </div>
          )}

          {reachedGoals.length > 0 && <ReachedGoals goals={reachedGoals} />}
        </>
      )}

      <DeleteGoalDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={(id) => deleteMutation.mutate(id)}
      />
    </div>
  )
}
