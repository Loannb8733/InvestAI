import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { counted } from '@/lib/utils'
import { apiClient } from '@/shared/api/client'
import { clientErrorMessage, serverMessage, validationMessage } from '@/shared/api/errors'
import { useAuthStore } from '@/stores/authStore'
import type { AlertCreate, AlertUpdate } from './types'

const SILENT = { silent: true }
const RETRY_LATER = 'Le serveur n’a pas répondu. Réessayez dans un instant.'

const failed = (title: string, message = clientErrorMessage) => (error: unknown) =>
  toast({ variant: 'destructive', title, description: message(error) ?? RETRY_LATER })

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.alerts.list() })
    queryClient.invalidateQueries({ queryKey: queryKeys.alerts.summary })
  }
}

export function useCreateAlert(onCreated: () => void) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (body: AlertCreate) => apiClient.post('/alerts', { body, ...SILENT }),
    onSuccess: () => {
      refresh()
      onCreated()
      toast({ title: 'Alerte créée avec succès' })
    },
    onError: failed('Alerte non créée', validationMessage),
  })
}

export function useUpdateAlert() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: AlertUpdate }) =>
      apiClient.patch('/alerts/{alert_id}', { path: { alert_id: id }, body, ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Alerte mise à jour' })
    },
    onError: failed('Alerte non modifiée'),
  })
}

export function useDeleteAlert() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/alerts/{alert_id}', { path: { alert_id: id }, ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Alerte supprimée' })
    },
    onError: failed('Alerte non supprimée'),
  })
}

export function useCheckAlerts() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: () => apiClient.post('/alerts/check', SILENT),
    onSuccess: (triggered) => {
      refresh()
      toast({
        title: triggered.length > 0 ? counted(triggered.length, 'alerte déclenchée', 'alertes déclenchées') : 'Aucune alerte déclenchée',
      })
    },
    onError: failed('Vérification impossible'),
  })
}

export function useSaveTelegram() {
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser)
  return useMutation({
    mutationFn: ({ chatId, enabled }: { chatId: string; enabled: boolean }) =>
      apiClient.patch('/auth/me', { body: { telegram_chat_id: chatId, telegram_enabled: enabled }, ...SILENT }),
    onSuccess: () => {
      fetchCurrentUser()
      toast({ title: 'Configuration Telegram enregistrée' })
    },
    onError: failed('Configuration Telegram non enregistrée'),
  })
}

export function useTelegramTest() {
  return useMutation({
    mutationFn: () => apiClient.post('/notifications/telegram/test', SILENT),
    onSuccess: () => {
      toast({ title: 'Message de test envoyé sur Telegram' })
    },
    onError: failed('Test Telegram non envoyé', serverMessage),
  })
}
