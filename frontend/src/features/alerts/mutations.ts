import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'
import { useAuthStore } from '@/stores/authStore'
import type { AlertCreate, AlertUpdate } from './types'

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.alerts.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.alerts.summary })
  }
}

export function useCreateAlert(onCreated: () => void) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (body: AlertCreate) => apiClient.post('/alerts', { body }),
    onSuccess: () => {
      refresh()
      onCreated()
      toast({ title: 'Alerte créée avec succès' })
    },
    onError: () => {
      toast({ title: 'Erreur lors de la création de l\'alerte', variant: 'destructive' })
    },
  })
}

export function useUpdateAlert() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: AlertUpdate }) =>
      apiClient.patch('/alerts/{alert_id}', { path: { alert_id: id }, body }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Alerte mise à jour' })
    },
    onError: () => {
      toast({ title: 'Erreur lors de la mise à jour', variant: 'destructive' })
    },
  })
}

export function useDeleteAlert() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/alerts/{alert_id}', { path: { alert_id: id } }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Alerte supprimée' })
    },
    onError: () => {
      toast({ title: 'Erreur lors de la suppression', variant: 'destructive' })
    },
  })
}

export function useCheckAlerts() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: () => apiClient.post('/alerts/check'),
    onSuccess: (triggered) => {
      refresh()
      if (triggered.length > 0) {
        toast({ title: `${triggered.length} alerte(s) déclenchée(s)` })
      } else {
        toast({ title: 'Aucune alerte déclenchée' })
      }
    },
    onError: () => {
      toast({ title: 'Erreur lors de la vérification', variant: 'destructive' })
    },
  })
}

export function useSaveTelegram() {
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser)
  return useMutation({
    mutationFn: ({ chatId, enabled }: { chatId: string; enabled: boolean }) =>
      apiClient.patch('/auth/me', { body: { telegram_chat_id: chatId, telegram_enabled: enabled } }),
    onSuccess: () => {
      fetchCurrentUser()
      toast({ title: 'Configuration Telegram enregistrée' })
    },
    onError: () => {
      toast({ title: 'Erreur lors de la sauvegarde', variant: 'destructive' })
    },
  })
}

export function useTelegramTest() {
  return useMutation({
    mutationFn: () => apiClient.post('/notifications/telegram/test'),
    onSuccess: () => {
      toast({ title: 'Message de test envoyé sur Telegram' })
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : 'Échec de l\'envoi'
      toast({ title: msg, variant: 'destructive' })
    },
  })
}
