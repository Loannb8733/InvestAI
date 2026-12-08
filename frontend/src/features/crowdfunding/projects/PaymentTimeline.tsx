import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/hooks/use-toast'
import { failed } from '@/shared/api/notify'
import { crowdfundingApi } from '../api'
import { queryKeys } from '@/lib/queryKeys'
import { formatCurrency } from '@/lib/utils'
import { ChevronDown, Clock, TrendingUp, Timer } from 'lucide-react'
import type { PaymentScheduleEntry, ScheduleStatus, CrowdfundingProject } from '../types'
import { useState, useMemo } from 'react'
import TimelineRow from './TimelineRow'
import { paymentType } from './repaymentForm'
import { formatPercent } from '@/lib/utils'
import { useMoney } from '../useMoney'

function splitReceived(entry: PaymentScheduleEntry, amount: number) {
  const expectedInterest = Number(entry.expected_interest)
  const expectedCapital = Number(entry.expected_capital)
  if (expectedCapital <= 0) return { interest: amount, capital: 0 }
  if (expectedInterest <= 0) return { interest: 0, capital: amount }
  const interest = Math.min(expectedInterest, amount)
  return { interest, capital: Math.round((amount - interest) * 100) / 100 }
}

interface PaymentTimelineProps {
  project: CrowdfundingProject
}

export default function PaymentTimeline({ project }: PaymentTimelineProps) {
  const { toast } = useToast()
  const { currency } = useMoney()
  const queryClient = useQueryClient()
  const [optimisticPaid, setOptimisticPaid] = useState<Set<string>>(new Set())
  const [showPaid, setShowPaid] = useState(false)

  const schedule = useMemo(() => project.schedule ?? [], [project.schedule])

  const markPaidMutation = useMutation({
    mutationFn: async ({ entry, paymentDate, amount }: { entry: PaymentScheduleEntry; paymentDate: string; amount: number }) => {
      const { interest, capital } = splitReceived(entry, amount)
      return crowdfundingApi.createRepayment(project.id, {
        payment_date: paymentDate,
        amount,
        payment_type: paymentType(interest, capital),
        interest_amount: interest > 0 ? interest : undefined,
        capital_amount: capital > 0 ? capital : undefined,
      })
    },
    onMutate: ({ entry }) => {
      setOptimisticPaid((prev) => new Set(prev).add(entry.id))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.crowdfunding.all })
      toast({ title: 'Remboursement enregistré' })
    },
    onError: failed('Enregistrement impossible'),
    onSettled: (_data, _err, { entry }) => {
      setOptimisticPaid((prev) => {
        const next = new Set(prev)
        next.delete(entry.id)
        return next
      })
    },
  })

  const repaymentMap = useMemo(() => {
    const map = new Map<string, { amount: number; payment_date: string; interest_amount: number | null; capital_amount: number | null }>()
    for (const r of project.repayments ?? []) {
      map.set(String(r.id).toLowerCase(), r)
    }
    return map
  }, [project.repayments])

  const { paidEntries, activeEntries, stats } = useMemo(() => {
    const paid: (PaymentScheduleEntry & { effectiveStatus: ScheduleStatus; actualAmount?: number; actualDate?: string })[] = []
    const active: (PaymentScheduleEntry & { effectiveStatus: ScheduleStatus })[] = []
    let overdueCount = 0
    let pendingCount = 0
    let totalExpectedCapital = 0
    let paidCapital = 0
    let totalExpectedInterest = 0
    let paidInterest = 0
    let totalActualReceived = 0

    for (const entry of schedule) {
      const isOptimistic = optimisticPaid.has(entry.id)
      const effectiveStatus: ScheduleStatus = isOptimistic ? 'paid' : entry.status

      totalExpectedCapital += Number(entry.expected_capital)
      totalExpectedInterest += Number(entry.expected_interest)

      if (effectiveStatus === 'paid') {
        const repayment = entry.repayment_id ? repaymentMap.get(String(entry.repayment_id).toLowerCase()) : undefined
        const actualAmount = repayment ? Number(repayment.amount) : (Number(entry.expected_capital) + Number(entry.expected_interest))
        const actualDate = repayment?.payment_date
        paid.push({ ...entry, effectiveStatus, actualAmount, actualDate })
        paidCapital += Number(entry.expected_capital)
        paidInterest += Number(entry.expected_interest)
        totalActualReceived += actualAmount
      } else {
        active.push({ ...entry, effectiveStatus })
        if (effectiveStatus === 'overdue') overdueCount++
        else pendingCount++
      }
    }

    const recoveryPercent = totalExpectedCapital > 0
      ? Math.min(100, (paidCapital / totalExpectedCapital) * 100)
      : 0

    return {
      paidEntries: paid,
      activeEntries: active,
      stats: {
        overdueCount,
        pendingCount,
        paidCount: paid.length,
        total: schedule.length,
        recoveryPercent,
        totalExpectedCapital,
        paidCapital,
        totalExpectedInterest,
        paidInterest,
        totalActualReceived,
      },
    }
  }, [schedule, optimisticPaid, repaymentMap])

  if (schedule.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <Clock className="h-8 w-8 mb-3 opacity-50" />
        <p className="text-sm">Aucun échéancier disponible</p>
        <p className="text-xs mt-1">Ajoute une date de début au projet pour générer l'échéancier</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-xl bg-gain/5 border border-gain/10 p-3 text-center">
          <p className="text-2xl font-serif font-medium tabular-nums text-gain">{stats.paidCount}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Payées</p>
        </div>
        <div className="rounded-xl bg-warning/5 border border-warning/10 p-3 text-center">
          <p className="text-2xl font-serif font-medium tabular-nums text-warning">{stats.pendingCount}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">En attente</p>
        </div>
        <div className={`rounded-xl p-3 text-center ${stats.overdueCount > 0 ? 'bg-loss/5 border border-loss/10' : 'bg-muted/30 border border-border/50'}`}>
          <p className={`text-2xl font-serif font-medium tabular-nums ${stats.overdueCount > 0 ? 'text-loss' : 'text-muted-foreground'}`}>{stats.overdueCount}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">En retard</p>
        </div>
        <div className="rounded-xl bg-muted/30 border border-border/50 p-3 text-center">
          <p className="text-2xl font-serif font-medium tabular-nums">{formatPercent(stats.recoveryPercent, 0)}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Capital récupéré</p>
        </div>
      </div>

      {project.delay_months > 0 && (
        <div className="flex items-center gap-2 rounded-lg bg-warning/10 border border-warning/20 px-3 py-2">
          <Timer className="h-4 w-4 text-warning shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-warning">
              Retard constaté : +{project.delay_months} mois
            </p>
            <p className="text-[11px] text-muted-foreground">
              Fin contractuelle : {project.estimated_end_date
                ? new Date(project.estimated_end_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
                : '—'}
              {' → '}Fin estimée : {project.estimated_end_date
                ? new Date(new Date(project.estimated_end_date).setMonth(new Date(project.estimated_end_date).getMonth() + project.delay_months)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
                : '—'}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="h-3 w-3" />
            Récupération du capital
          </span>
          <span className="tabular-nums font-medium">
            {formatCurrency(stats.paidCapital, currency)} / {formatCurrency(stats.totalExpectedCapital, currency)}
          </span>
        </div>
        <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out bg-gain"
            style={{ width: `${stats.recoveryPercent}%` }}
          />
        </div>
      </div>

      {paidEntries.length > 0 && (
        <div>
          <button
            onClick={() => setShowPaid(!showPaid)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-2"
          >
            <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${showPaid ? 'rotate-180' : ''}`} />
            {paidEntries.length} échéance{paidEntries.length > 1 ? 's' : ''} payée{paidEntries.length > 1 ? 's' : ''}
          </button>
          {showPaid && (
            <div className="space-y-1 pl-1">
              {paidEntries.map((entry) => (
                <TimelineRow
                  key={entry.id}
                  entry={entry}
                  effectiveStatus="paid"
                  isOptimistic={optimisticPaid.has(entry.id)}
                  actualAmount={entry.actualAmount}
                  actualDate={entry.actualDate}
                  currency={currency}
                  compact
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeEntries.length > 0 && (
        <div className="space-y-1">
          {paidEntries.length > 0 && activeEntries.length > 0 && (
            <p className="text-xs text-muted-foreground mb-2 font-medium">Échéances à venir</p>
          )}
          {activeEntries.map((entry) => (
            <TimelineRow
              key={entry.id}
              entry={entry}
              effectiveStatus={entry.effectiveStatus}
              isOptimistic={optimisticPaid.has(entry.id)}
              onMarkPaid={(paymentDate, amount) => markPaidMutation.mutate({ entry, paymentDate, amount })}
              isPendingMutation={markPaidMutation.isPending}
              currency={currency}
            />
          ))}
        </div>
      )}
    </div>
  )
}
