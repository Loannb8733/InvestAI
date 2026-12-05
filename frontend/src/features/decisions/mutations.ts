import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'
import type { ActionDecision, PlannedOrderStatus, StrategyCreate, TemplateParams } from './types'

function useRefresh(queryKey: readonly unknown[]) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey })
}

export function useUpdatePlannedOrder() {
  const refresh = useRefresh(queryKeys.predictions.plannedOrders)
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PlannedOrderStatus }) =>
      apiClient.patch('/predictions/planned-orders/{order_id}', { path: { order_id: id }, body: { status } }),
    onSuccess: (_data, vars) => {
      refresh()
      toast({ title: vars.status === 'executed' ? 'Ordre marqué comme exécuté' : 'Ordre annulé' })
    },
    onError: () => {
      toast({ variant: 'destructive', title: 'Erreur', description: "Impossible de mettre à jour l'ordre." })
    },
  })
}

export function useCreateStrategy(onCreated: () => void) {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: (body: StrategyCreate) => apiClient.post('/strategies', { body }),
    onSuccess: () => {
      refresh()
      onCreated()
      toast({ title: 'Stratégie créée' })
    },
    onError: () => {
      toast({ variant: 'destructive', title: 'Erreur', description: 'Impossible de créer la stratégie.' })
    },
  })
}

export function useRejectStrategy() {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: (id: string) => apiClient.patch('/strategies/{strategy_id}/reject', { path: { strategy_id: id } }),
    onSuccess: refresh,
  })
}

export function useDeleteStrategy() {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/strategies/{strategy_id}', { path: { strategy_id: id } }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Stratégie supprimée' })
    },
  })
}

export function useDecideAction() {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: ({ actionId, status }: { actionId: string; status: ActionDecision }) =>
      apiClient.patch('/strategies/actions/{action_id}', { path: { action_id: actionId }, body: { status } }),
    onSuccess: refresh,
  })
}

export function useUpdateActionAmount() {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: ({ actionId, amount }: { actionId: string; amount: number }) =>
      apiClient.patch('/strategies/actions/{action_id}', { path: { action_id: actionId }, body: { amount } }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Montant mis à jour' })
    },
  })
}

export function useSimulateStrategy() {
  return useMutation({
    mutationFn: ({ params, backtestStart }: { params: TemplateParams; backtestStart: string }) =>
      apiClient.post('/strategies/simulate', { body: { params, backtest_start: backtestStart || null } }),
  })
}

export function useSaveTemplateStrategy(onSaved: () => void) {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: ({ name, params }: { name: string; params: TemplateParams }) =>
      apiClient.post('/strategies/from-template', { body: { name, params } }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Stratégie programmée', description: 'Son échéancier apparaît dans vos stratégies actives.' })
      onSaved()
    },
  })
}
