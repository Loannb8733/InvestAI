import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { apiClient } from '@/shared/api/client'
import type { EventCreate } from './types'

const failed = (description: string) => () => toast({ variant: 'destructive', title: 'Erreur', description })

const plural = (count: number, word: string) => `${word}${count > 1 ? 's' : ''}`

function useRefresh() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.calendar.all })
}

export function useCreateEvent(onDone: () => void) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (body: EventCreate) => apiClient.post('/calendar', { body }),
    onSuccess: () => {
      refresh()
      onDone()
      toast({ title: 'Événement créé', description: "L'événement a été ajouté." })
    },
    onError: failed("Impossible de créer l'événement."),
  })
}

export function useUpdateEvent(onDone: () => void) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: EventCreate }) =>
      apiClient.patch('/calendar/{event_id}', { path: { event_id: id }, body }),
    onSuccess: () => {
      refresh()
      onDone()
      toast({ title: 'Événement mis à jour' })
    },
    onError: failed("Impossible de modifier l'événement."),
  })
}

export function useCompleteEvent() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => apiClient.post('/calendar/{event_id}/complete', { path: { event_id: id } }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Événement complété' })
    },
    onError: failed("Impossible de compléter l'événement."),
  })
}

export function useDeleteEvent() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => apiClient.delete('/calendar/{event_id}', { path: { event_id: id } }),
    onSuccess: () => {
      refresh()
      toast({ title: 'Événement supprimé' })
    },
    onError: failed("Impossible de supprimer l'événement."),
  })
}

export function useSeedTaxEvents() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: () => apiClient.post('/calendar/seed-tax-events'),
    onSuccess: ({ created }) => {
      refresh()
      toast({
        title:
          created > 0
            ? `${created} ${plural(created, 'échéance')} ${plural(created, 'fiscale')} ${plural(created, 'ajoutée')}`
            : 'Aucune échéance à ajouter',
        description: 'Dates indicatives — vérifiez sur impots.gouv.fr.',
      })
    },
    onError: failed("Impossible d'ajouter les échéances fiscales."),
  })
}
