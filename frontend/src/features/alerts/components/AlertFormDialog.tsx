import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { toast } from '@/hooks/use-toast'
import { EMPTY_FORM, formProblem, toAlertCreate, type AlertForm } from '../form'
import { useCreateAlert } from '../mutations'
import type { ConditionInfo } from '../types'
import AlertFormFields, { type AssetOption } from './AlertFormFields'

interface AlertFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conditions: ConditionInfo[] | undefined
  assets: AssetOption[] | undefined
  disabled: boolean
}

export default function AlertFormDialog({ open, onOpenChange, conditions, assets, disabled }: AlertFormDialogProps) {
  const [form, setForm] = useState<AlertForm>(EMPTY_FORM)
  const create = useCreateAlert(() => {
    onOpenChange(false)
    setForm(EMPTY_FORM)
  })

  const submit = () => {
    const problem = formProblem(form, conditions)
    if (problem) {
      toast({ title: problem, variant: 'destructive' })
      return
    }
    create.mutate(toAlertCreate(form, conditions))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle alerte
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Créer une alerte</DialogTitle>
          <DialogDescription>
            Configurez une alerte pour être notifié des variations de prix
          </DialogDescription>
        </DialogHeader>
        <AlertFormFields
          form={form}
          conditions={conditions}
          assets={assets}
          update={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={submit} disabled={create.isPending}>
            {create.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Créer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
