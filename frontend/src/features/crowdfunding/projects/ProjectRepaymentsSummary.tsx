import { counted, formatCurrency } from '@/lib/utils'
import { X } from 'lucide-react'
import type { CrowdfundingProject } from '../types'
import { paymentTypeLabel, splitRepayments } from './repaymentForm'
import { useMoney } from '../useMoney'

interface ProjectRepaymentsSummaryProps {
  project: CrowdfundingProject
  onDeleteRepayment: (repaymentId: string) => void
}

const REVEAL = 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100'

export default function ProjectRepaymentsSummary({ project: p, onDeleteRepayment }: ProjectRepaymentsSummaryProps) {
  const { currency } = useMoney()
  const repayments = p.repayments ?? []
  const { interest, unsplit } = splitRepayments(repayments)
  const projected = p.projected_interest_gross ?? 0
  const unsplitTotal = unsplit.reduce((sum, r) => sum + Number(r.amount), 0)

  return (
    <div className="border-t pt-3 space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Intérêts (bruts)</span>
        <span>
          <span className="font-medium text-gain">{formatCurrency(interest, currency)}</span>
          <span className="text-muted-foreground"> / {formatCurrency(projected, currency)}</span>
        </span>
      </div>
      {projected > 0 && (
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-gain rounded-full transition-all" style={{ width: `${Math.min(100, (interest / projected) * 100)}%` }} />
        </div>
      )}
      {unsplit.length > 0 && (
        <p className="text-xs text-warning">
          {`${counted(unsplit.length, 'versement', 'versements')} à ventiler (${formatCurrency(unsplitTotal, currency)}) : non compté dans les intérêts ni dans le capital. Supprime-le puis saisis-le de nouveau avec le détail intérêts et capital.`}
        </p>
      )}
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Total reçu (brut, capital + intérêts)</span>
        <span className="font-medium">{formatCurrency(p.total_received, currency)}</span>
      </div>
      {repayments.length > 0 && (
        <div className="space-y-1">
          {repayments.slice(0, 3).map((r) => (
            <div key={r.id} className="flex items-center justify-between text-xs group">
              <span className="text-muted-foreground">
                {new Date(r.payment_date).toLocaleDateString('fr-FR')} — {paymentTypeLabel(r.payment_type)}
              </span>
              <span className="flex items-center gap-1">
                <span className="font-medium text-gain">+{formatCurrency(r.amount, currency)}</span>
                <button
                  aria-label="Supprimer ce versement"
                  onClick={() => onDeleteRepayment(r.id)}
                  className={`${REVEAL} text-muted-foreground hover:text-destructive transition-opacity`}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            </div>
          ))}
          {repayments.length > 3 && (
            <p className="text-xs text-muted-foreground">+ {counted(repayments.length - 3, 'autre versement', 'autres versements')}</p>
          )}
        </div>
      )}
    </div>
  )
}
