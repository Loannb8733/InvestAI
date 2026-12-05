import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Loader2, Plus, X } from 'lucide-react'
import { useCreateStrategy } from '../mutations'
import { ACTION_LABELS } from '../simulatorModel'

interface FormAction {
  action: string
  symbol: string
  amount: string
  currency: string
  reason: string
}

const EMPTY_ACTION: FormAction = { action: 'DCA', symbol: '', amount: '', currency: 'EUR', reason: '' }
const ACTION_TYPES = ['DCA', 'ACHAT', 'VENDRE', 'ALLÉGER', 'RENFORCER', 'PRENDRE PROFITS', 'HOLD', 'SWAP'] as const
const CURRENCIES = ['EUR', 'USD', 'BTC'] as const

interface ActionFieldsProps {
  index: number
  value: FormAction
  removable: boolean
  onChange: (field: keyof FormAction, value: string) => void
  onRemove: () => void
}

function ActionFields({ index, value, removable, onChange, onRemove }: ActionFieldsProps) {
  const id = (field: keyof FormAction) => `decisions-action-${index}-${field}`
  return (
    <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">Action {index + 1}</span>
        {removable && (
          <Button type="button" variant="ghost" size="sm" className="h-6 w-6 p-0 tap-target" onClick={onRemove}>
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor={id('action')} className="text-xs">Type</Label>
          <Select value={value.action} onValueChange={(v) => onChange('action', v)}>
            <SelectTrigger id={id('action')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ACTION_TYPES.map((t) => <SelectItem key={t} value={t}>{ACTION_LABELS[t] ?? t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={id('symbol')} className="text-xs">Symbole</Label>
          <Input id={id('symbol')} value={value.symbol} onChange={(e) => onChange('symbol', e.target.value.toUpperCase())} placeholder="BTC, ETH, SOL..." />
        </div>
        <div className="space-y-1">
          <Label htmlFor={id('amount')} className="text-xs">Montant</Label>
          <Input id={id('amount')} type="number" step="0.01" min="0" value={value.amount} onChange={(e) => onChange('amount', e.target.value)} placeholder="100" />
        </div>
        <div className="space-y-1">
          <Label htmlFor={id('currency')} className="text-xs">Devise</Label>
          <Select value={value.currency} onValueChange={(v) => onChange('currency', v)}>
            <SelectTrigger id={id('currency')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor={id('reason')} className="text-xs">Raison / Note</Label>
        <Input id={id('reason')} value={value.reason} onChange={(e) => onChange('reason', e.target.value)} placeholder="Ex: Accumuler pendant le bear market" />
      </div>
    </div>
  )
}

function toActions(actions: FormAction[]) {
  return actions
    .filter((a) => a.symbol.trim() || a.action === 'HOLD')
    .map((a) => ({
      action: a.action,
      symbol: a.symbol.trim() || undefined,
      amount: a.amount ? parseFloat(a.amount) : undefined,
      currency: a.currency,
      reason: a.reason.trim() || undefined,
    }))
}

export default function FreeStrategyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [actions, setActions] = useState<FormAction[]>([{ ...EMPTY_ACTION }])

  const reset = () => {
    setName('')
    setDescription('')
    setActions([{ ...EMPTY_ACTION }])
  }
  const close = () => {
    onOpenChange(false)
    reset()
  }
  const create = useCreateStrategy(close)
  const update = (idx: number, field: keyof FormAction, value: string) =>
    setActions((prev) => prev.map((a, i) => (i === idx ? { ...a, [field]: value } : a)))

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) reset() }}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Stratégie libre</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-4">
          <div className="space-y-2">
            <Label htmlFor="decisions-strategy-name">Nom de la stratégie</Label>
            <Input id="decisions-strategy-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: DCA Bitcoin hebdomadaire" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="decisions-strategy-desc">Description / Règles</Label>
            <Textarea
              id="decisions-strategy-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez votre stratégie, vos règles d'entrée/sortie, conditions de marché..."
              rows={3}
            />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Actions prévues</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setActions((prev) => [...prev, { ...EMPTY_ACTION }])}>
                <Plus className="h-3 w-3 mr-1" />
                Ajouter
              </Button>
            </div>
            {actions.map((action, idx) => (
              <ActionFields
                key={idx}
                index={idx}
                value={action}
                removable={actions.length > 1}
                onChange={(field, value) => update(idx, field, value)}
                onRemove={() => setActions((prev) => prev.filter((_, i) => i !== idx))}
              />
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Annuler
          </Button>
          <Button
            onClick={() => create.mutate({ name, description, actions: toActions(actions) })}
            disabled={!name.trim() || create.isPending}
          >
            {create.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Créer la stratégie
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
