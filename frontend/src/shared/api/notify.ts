import { toast } from '@/hooks/use-toast'
import { clientErrorMessage } from '@/shared/api/errors'

export const SILENT = { silent: true }
export const RETRY_LATER = 'Le serveur n’a pas répondu. Réessaie dans un instant.'

export const failed = (title: string, message = clientErrorMessage) => (error: unknown) =>
  toast({ variant: 'destructive', title, description: message(error) ?? RETRY_LATER })
