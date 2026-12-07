import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { Goal } from '../types'

interface DeleteGoalDialogProps {
  target: Goal | null
  onClose: () => void
  onConfirm: (id: string) => void
}

export function DeleteGoalDialog({ target, onClose, onConfirm }: DeleteGoalDialogProps) {
  return (
    <AlertDialog open={!!target} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer cet objectif ?</AlertDialogTitle>
          <AlertDialogDescription>
            Vous êtes sur le point de supprimer l'objectif{' '}
            <strong>{target?.name}</strong>. Cette action est irréversible.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (target) {
                onConfirm(target.id)
                onClose()
              }
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Supprimer
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
