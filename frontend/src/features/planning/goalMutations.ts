import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'
import type { GoalCreate, GoalDraft } from './types'

function useRefreshGoals() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.goals.all })
}

export function useCreateGoal(onDone: () => void) {
  const refresh = useRefreshGoals()
  return useMutation({
    mutationFn: (draft: GoalDraft) => apiClient.post('/goals', { body: draft as GoalCreate }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Objectif créé' })
      onDone()
    },
    onError: (error: unknown) => {
      const axiosErr = error as { response?: { data?: { detail?: string } } }
      const detail = axiosErr?.response?.data?.detail || "Impossible de créer l'objectif"
      toast({ variant: 'destructive', title: 'Erreur', description: detail })
    },
  })
}

export function useSyncGoal() {
  const refresh = useRefreshGoals()
  const [syncing, setSyncing] = useState<Set<string>>(new Set())
  const mutation = useMutation({
    mutationFn: (id: string) => apiClient.post('/goals/{goal_id}/sync', { path: { goal_id: id } }),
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
    onError: () => {
      toast({ variant: 'destructive', title: 'Erreur', description: "Impossible de synchroniser l'objectif" })
    },
  })
  return { sync: mutation.mutate, syncing }
}

export function useDeleteGoal() {
  const refresh = useRefreshGoals()
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/goals/{goal_id}', { path: { goal_id: id } }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Objectif supprimé' })
    },
    onError: () => {
      toast({ variant: 'destructive', title: 'Erreur', description: "Impossible de supprimer l'objectif" })
    },
  })
}
