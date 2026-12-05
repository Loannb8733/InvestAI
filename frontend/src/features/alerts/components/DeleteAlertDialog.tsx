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
import type { Alert } from '../types'

interface DeleteAlertDialogProps {
  target: Alert | null
  onConfirm: (alert: Alert) => void
  onClose: () => void
}

export default function DeleteAlertDialog({ target, onConfirm, onClose }: DeleteAlertDialogProps) {
  return (
    <AlertDialog open={!!target} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer cette alerte ?</AlertDialogTitle>
          <AlertDialogDescription>
            Vous êtes sur le point de supprimer l'alerte{' '}
            <strong>{target?.name}</strong>. Cette action est irréversible.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (target) {
                onConfirm(target)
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
