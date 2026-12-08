import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient, type Schema } from '@/shared/api/client'
import { validationMessage } from '@/shared/api/errors'
import { failed, SILENT } from '@/shared/api/notify'
import type { GoalCreate, GoalDraft, GoalKind, GoalPriority, GoalStrategy } from './types'

const KIND: Record<GoalKind, Schema<'GoalType'>> = { asset: 'ASSET', savings: 'SAVINGS' }
const PRIORITY: Record<GoalPriority, Schema<'GoalPriority'>> = { low: 'LOW', medium: 'MEDIUM', high: 'HIGH' }
const STRATEGY: Record<GoalStrategy, Schema<'GoalStrategy'>> = {
  conservative: 'CONSERVATIVE',
  moderate: 'MODERATE',
  aggressive: 'AGGRESSIVE',
}

const toCreate = (draft: GoalDraft): GoalCreate => ({
  ...draft,
  goal_type: KIND[draft.goal_type],
  priority: PRIORITY[draft.priority],
  strategy_type: STRATEGY[draft.strategy_type],
})

function useRefreshGoals() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.goals.all })
}

export function useCreateGoal(onDone: () => void) {
  const refresh = useRefreshGoals()
  return useMutation({
    mutationFn: (draft: GoalDraft) => apiClient.post('/goals', { body: toCreate(draft), ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Objectif créé' })
      onDone()
    },
    onError: failed('Objectif non créé', validationMessage),
  })
}

export function useSyncGoal() {
  const refresh = useRefreshGoals()
  const [syncing, setSyncing] = useState<Set<string>>(new Set())
  const mutation = useMutation({
    mutationFn: (id: string) => apiClient.post('/goals/{goal_id}/sync', { path: { goal_id: id }, ...SILENT }),
    onMutate: (id) => {
      setSyncing((prev) => new Set(prev).add(id))
    },
    onSettled: (_, __, id) => {
      setSyncing((prev) => { const next = new Set(prev); next.delete(id); return next })
    },
    onSuccess: () => {
      refresh()
      toast({ title: 'Objectif synchronisé avec le portefeuille' })
    },
    onError: failed('Objectif non synchronisé'),
  })
  return { sync: mutation.mutate, syncing }
}

export function useDeleteGoal() {
  const refresh = useRefreshGoals()
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/goals/{goal_id}', { path: { goal_id: id }, ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Objectif supprimé' })
    },
    onError: failed('Objectif non supprimé'),
  })
}
