import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { clientErrorMessage } from '@/shared/api/errors'
import { apiClient } from '@/shared/api/client'
import { RETRY_LATER } from './simulatorModel'
import type { ActionDecision, PlannedOrderStatus, StrategyCreate, TemplateParams } from './types'

const SILENT = { silent: true }

function useRefresh(queryKey: readonly unknown[]) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey })
}

const failed = (title: string) => (error: unknown) =>
  toast({ variant: 'destructive', title, description: clientErrorMessage(error) ?? RETRY_LATER })

export function useUpdatePlannedOrder() {
  const refresh = useRefresh(queryKeys.predictions.plannedOrders)
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PlannedOrderStatus }) =>
      apiClient.patch('/predictions/planned-orders/{order_id}', { path: { order_id: id }, body: { status }, ...SILENT }),
    onSuccess: (_data, vars) => {
      refresh()
      toast({ title: vars.status === 'executed' ? 'Ordre marqué comme exécuté' : 'Ordre annulé' })
    },
    onError: failed('Ordre non mis à jour'),
  })
}

export function useCreateStrategy(onCreated: () => void) {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: (body: StrategyCreate) => apiClient.post('/strategies', { body, ...SILENT }),
    onSuccess: () => {
      refresh()
      onCreated()
      toast({ title: 'Stratégie créée' })
    },
    onError: failed('Stratégie non créée'),
  })
}

export function useRejectStrategy() {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.patch('/strategies/{strategy_id}/reject', { path: { strategy_id: id }, ...SILENT }),
    onSuccess: refresh,
    onError: failed('Stratégie non archivée'),
  })
}

export function useDeleteStrategy() {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/strategies/{strategy_id}', { path: { strategy_id: id }, ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Stratégie supprimée' })
    },
    onError: failed('Stratégie non supprimée'),
  })
}

export function useDecideAction() {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: ({ actionId, status }: { actionId: string; status: ActionDecision }) =>
      apiClient.patch('/strategies/actions/{action_id}', { path: { action_id: actionId }, body: { status }, ...SILENT }),
    onSuccess: refresh,
    onError: failed('Échéance non mise à jour'),
  })
}

export function useUpdateActionAmount() {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: ({ actionId, amount }: { actionId: string; amount: number }) =>
      apiClient.patch('/strategies/actions/{action_id}', { path: { action_id: actionId }, body: { amount }, ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Montant mis à jour' })
    },
    onError: failed('Montant non modifié'),
  })
}

export function useSimulateStrategy() {
  return useMutation({
    mutationFn: ({ params, backtestStart }: { params: TemplateParams; backtestStart: string }) =>
      apiClient.post('/strategies/simulate', { body: { params, backtest_start: backtestStart || null }, ...SILENT }),
  })
}

export function useSaveTemplateStrategy(onSaved: () => void) {
  const refresh = useRefresh(queryKeys.strategies.all)
  return useMutation({
    mutationFn: ({ name, params }: { name: string; params: TemplateParams }) =>
      apiClient.post('/strategies/from-template', { body: { name, params }, ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Stratégie programmée', description: 'Son échéancier apparaît dans vos stratégies actives.' })
      onSaved()
    },
  })
}
