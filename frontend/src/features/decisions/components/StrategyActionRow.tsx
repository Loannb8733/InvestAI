import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Check, CircleDot, X } from 'lucide-react'
import { ACTION_LABELS } from '../simulatorModel'
import type { ActionDecision, StrategyAction } from '../types'

const ACTION_BADGE: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  PENDING: { label: 'En attente', variant: 'outline' },
  EXECUTED: { label: 'Exécutée', variant: 'default' },
  SKIPPED: { label: 'Ignorée', variant: 'secondary' },
}

interface StrategyActionRowProps {
  action: StrategyAction
  onDecide: (actionId: string, status: ActionDecision) => void
  onUpdateAmount: (actionId: string, amount: number) => void
}

function AmountEditor({ action, onSubmit, onCancel }: { action: StrategyAction; onSubmit: (amount: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(action.amount != null ? String(action.amount) : '')
  return (
    <div className="flex items-center gap-1">
      <Input
        type="number"
        step="0.01"
        min="0"
        className="h-7 w-24 text-sm"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSubmit(value)
          if (e.key === 'Escape') onCancel()
        }}
        autoFocus
      />
      <span className="text-xs text-muted-foreground">{action.currency}</span>
      <Button size="sm" variant="ghost" className="h-6 w-6 p-0 tap-target" onClick={() => onSubmit(value)}>
        <Check className="h-3 w-3" />
      </Button>
      <Button size="sm" variant="ghost" className="h-6 w-6 p-0 tap-target" onClick={onCancel}>
        <X className="h-3 w-3" />
      </Button>
    </div>
  )
}

export default function StrategyActionRow({ action, onDecide, onUpdateAmount }: StrategyActionRowProps) {
  const [editing, setEditing] = useState(false)
  const badge = ACTION_BADGE[action.status] || ACTION_BADGE.PENDING
  const pending = action.status === 'PENDING'
  const showsAmount = (action.amount != null && action.amount > 0) || pending

  const submit = (value: string) => {
    const amount = parseFloat(value)
    if (amount > 0) onUpdateAmount(action.id, amount)
    setEditing(false)
  }

  return (
    <div className="flex items-center justify-between p-3 rounded-md bg-muted/30 gap-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <CircleDot className="h-4 w-4 text-muted-foreground shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium">{ACTION_LABELS[action.action] ?? action.action}</span>
            {action.symbol && <Badge variant="outline" className="text-xs">{action.symbol}</Badge>}
            {showsAmount && (editing ? (
              <AmountEditor action={action} onSubmit={submit} onCancel={() => setEditing(false)} />
            ) : (
              <button
                type="button"
                className={`text-sm ${pending ? 'text-foreground underline decoration-dashed underline-offset-4 cursor-pointer hover:text-primary' : 'text-muted-foreground'}`}
                disabled={!pending}
                onClick={() => pending && setEditing(true)}
                title={pending ? 'Cliquer pour modifier le montant' : undefined}
              >
                {action.amount != null ? formatCurrency(action.amount, action.currency) : 'Saisir le montant'}
              </button>
            ))}
            <Badge variant={badge.variant} className="text-xs">{badge.label}</Badge>
          </div>
          {action.scheduled_at && pending && (
            <p className="text-xs text-muted-foreground mt-0.5">Prévue le {formatDate(action.scheduled_at)}</p>
          )}
          {action.reason && <p className="text-xs text-muted-foreground mt-0.5">{action.reason}</p>}
        </div>
      </div>
      {pending && (
        <div className="flex gap-1 shrink-0">
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onDecide(action.id, 'EXECUTED')}>
            <Check className="h-3 w-3 mr-1" />
            Fait
          </Button>
          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => onDecide(action.id, 'SKIPPED')}>
            Ignorer
          </Button>
        </div>
      )}
    </div>
  )
}
