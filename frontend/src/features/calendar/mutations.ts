import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { counted } from '@/lib/utils'
import { apiClient } from '@/shared/api/client'
import { clientErrorMessage, validationMessage } from '@/shared/api/errors'
import type { EventCreate, EventUpdate } from './types'

const SILENT = { silent: true }
const RETRY_LATER = 'Le serveur n’a pas répondu. Réessayez dans un instant.'

const failed = (title: string, message = clientErrorMessage) => (error: unknown) =>
  toast({ variant: 'destructive', title, description: message(error) ?? RETRY_LATER })

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.calendar.events() })
    queryClient.invalidateQueries({ queryKey: queryKeys.calendar.upcoming() })
    queryClient.invalidateQueries({ queryKey: queryKeys.calendar.summary })
    queryClient.invalidateQueries({ queryKey: queryKeys.calendar.passiveIncome })
  }
}

export function useCreateEvent(onDone: () => void) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (body: EventCreate) => apiClient.post('/calendar', { body, ...SILENT }),
    onSuccess: () => {
      refresh()
      onDone()
      toast({ title: 'Événement créé', description: "L'événement a été ajouté." })
    },
    onError: failed('Événement non créé', validationMessage),
  })
}

export function useUpdateEvent(onDone: () => void) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: EventUpdate }) =>
      apiClient.patch('/calendar/{event_id}', { path: { event_id: id }, body, ...SILENT }),
    onSuccess: () => {
      refresh()
      onDone()
      toast({ title: 'Événement mis à jour' })
    },
    onError: failed('Événement non modifié', validationMessage),
  })
}

export function useCompleteEvent() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => apiClient.post('/calendar/{event_id}/complete', { path: { event_id: id }, ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Événement complété' })
    },
    onError: failed('Événement non complété'),
  })
}

export function useDeleteEvent() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/calendar/{event_id}', { path: { event_id: id }, ...SILENT }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Événement supprimé' })
    },
    onError: failed('Événement non supprimé'),
  })
}

export function useSeedTaxEvents() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: () => apiClient.post('/calendar/seed-tax-events', SILENT),
    onSuccess: ({ created, message }) => {
      refresh()
      toast(
        created > 0
          ? {
              title: counted(created, 'échéance fiscale ajoutée', 'échéances fiscales ajoutées'),
              description: 'Dates indicatives — vérifiez sur impots.gouv.fr.',
            }
          : { title: message },
      )
    },
    onError: failed('Échéances fiscales non ajoutées'),
  })
}
