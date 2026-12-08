import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatCurrency } from '@/lib/utils'
import { CheckCircle2, Circle, AlertTriangle, Loader2, Banknote, CalendarCheck } from 'lucide-react'
import { useId } from 'react'
import { currencySymbol } from '@/lib/utils'
import type { PaymentScheduleEntry, ScheduleStatus } from '../types'
import { localToday } from './format'

const STATUS_CONFIG: Record<
  ScheduleStatus,
  { icon: typeof CheckCircle2; color: string; label: string; bg: string; dot: string }
> = {
  paid: {
    icon: CheckCircle2,
    color: 'text-gain',
    label: 'Échéance payée',
    bg: 'bg-gain/10 ring-1 ring-gain/20',
    dot: 'bg-gain',
  },
  pending: {
    icon: Circle,
    color: 'text-warning',
    label: 'Échéance en attente',
    bg: 'bg-warning/10 ring-1 ring-warning/20',
    dot: 'bg-warning',
  },
  overdue: {
    icon: AlertTriangle,
    color: 'text-loss',
    label: 'Échéance en retard',
    bg: 'bg-loss/10 ring-1 ring-loss/20',
    dot: 'bg-loss',
  },
}

export default function TimelineRow({
  entry,
  effectiveStatus,
  isOptimistic,
  onMarkPaid,
  isPendingMutation,
  actualAmount,
  actualDate,
  compact,
  currency,
}: {
  entry: PaymentScheduleEntry
  effectiveStatus: ScheduleStatus
  isOptimistic: boolean
  onMarkPaid?: (paymentDate: string, amount: number) => void
  isPendingMutation?: boolean
  actualAmount?: number
  actualDate?: string
  compact?: boolean
  currency: string
}) {
  const fieldId = useId()
  const config = STATUS_CONFIG[effectiveStatus]
  const Icon = config.icon
  const expectedAmount = Number(entry.expected_capital) + Number(entry.expected_interest)
  const isPending = effectiveStatus === 'pending' || effectiveStatus === 'overdue'
  const [paymentDate, setPaymentDate] = useState(localToday)
  const [editedAmount, setEditedAmount] = useState(expectedAmount.toFixed(2))
  const [popoverOpen, setPopoverOpen] = useState(false)
  const displayAmount = effectiveStatus === 'paid' && actualAmount != null ? Number(actualAmount) : expectedAmount
  const displayDate = effectiveStatus === 'paid' && actualDate ? actualDate : entry.due_date

  return (
    <div
      className={`group flex items-center gap-3 rounded-lg px-3 transition-colors duration-150 ${
        compact ? 'py-1.5' : 'py-2.5 hover:bg-muted/30'
      } ${effectiveStatus === 'overdue' ? 'bg-loss/3' : ''}`}
    >
      <div className={`flex items-center justify-center w-7 h-7 rounded-full shrink-0 ${config.bg} transition-all duration-300 ${
        isOptimistic ? 'scale-110' : ''
      }`}>
        {isOptimistic ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-gain" />
        ) : (
          <Icon className={`h-3.5 w-3.5 ${config.color}`} aria-hidden="true" />
        )}
      </div>

      <span className="sr-only">{config.label}</span>
      <div className={`min-w-[90px] ${compact ? 'text-xs' : 'text-sm'}`}>
        <span className={effectiveStatus === 'paid' && !compact ? 'text-muted-foreground' : 'font-medium'}>
          {new Date(displayDate).toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      </div>

      <div className="flex-1 flex items-center gap-3 min-w-0">
        {entry.expected_interest > 0 && (
          <span className={`text-xs tabular-nums ${compact ? 'text-muted-foreground' : ''}`}>
            <span className="text-muted-foreground">Int. </span>
            {formatCurrency(entry.expected_interest, currency)}
          </span>
        )}
        {entry.expected_capital > 0 && (
          <span className={`text-xs tabular-nums ${compact ? 'text-muted-foreground' : ''}`}>
            <span className="text-muted-foreground">Cap. </span>
            {formatCurrency(entry.expected_capital, currency)}
          </span>
        )}
      </div>

      <span className={`text-sm font-semibold tabular-nums shrink-0 ${
        effectiveStatus === 'paid'
          ? 'text-gain'
          : effectiveStatus === 'overdue'
            ? 'text-loss'
            : ''
      }`}>
        {formatCurrency(displayAmount, currency)}
      </span>

      <div className="w-[110px] shrink-0 flex justify-end">
        {isPending && !isOptimistic && onMarkPaid && (
          <Popover
            open={popoverOpen}
            onOpenChange={(open) => {
              if (open) setPaymentDate(localToday())
              setPopoverOpen(open)
            }}
          >
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2.5 text-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity hover:bg-gain/10 hover:text-gain"
                disabled={isPendingMutation}
              >
                <Banknote className="h-3.5 w-3.5 mr-1" />
                Reçu
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-3" align="end" side="top">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor={`${fieldId}-date`} className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                    <CalendarCheck className="h-3 w-3" />
                    Date de réception
                  </label>
                  <Input
                    id={`${fieldId}-date`}
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor={`${fieldId}-amount`} className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                    <Banknote className="h-3 w-3" />
                    {`Montant reçu (${currencySymbol(currency)})`}
                  </label>
                  <Input
                    id={`${fieldId}-amount`}
                    type="number"
                    step="0.01"
                    min="0"
                    value={editedAmount}
                    onChange={(e) => setEditedAmount(e.target.value)}
                    className="h-8 text-xs"
                  />
                  {parseFloat(editedAmount) !== expectedAmount && (
                    <p className="text-[10px] text-muted-foreground">
                      Attendu : {formatCurrency(expectedAmount, currency)}
                    </p>
                  )}
                </div>
                <Button
                  size="sm"
                  className="w-full h-7 text-xs bg-gain hover:bg-gain"
                  onClick={() => {
                    onMarkPaid(paymentDate, parseFloat(editedAmount) || expectedAmount)
                    setPopoverOpen(false)
                  }}
                  disabled={isPendingMutation || !paymentDate || (parseFloat(editedAmount) || 0) <= 0}
                >
                  {isPendingMutation ? (
                    <Loader2 className="h-3 w-3 animate-spin mr-1" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                  )}
                  Confirmer
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        )}
        {effectiveStatus === 'paid' && !isOptimistic && !compact && (
          <Badge variant="outline" className="text-gain border-gain/20 text-[10px] px-1.5">
            Payé
          </Badge>
        )}
      </div>
    </div>
  )
}
