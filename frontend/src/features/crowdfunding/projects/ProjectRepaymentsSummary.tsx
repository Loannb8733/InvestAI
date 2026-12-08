import { formatCurrency } from '@/lib/utils'
import { X } from 'lucide-react'
import type { CrowdfundingProject } from '../types'
import { PAYMENT_TYPE_LABELS } from './repaymentForm'

interface ProjectRepaymentsSummaryProps {
  project: CrowdfundingProject
  onDeleteRepayment: (repaymentId: string) => void
}

export default function ProjectRepaymentsSummary({ project: p, onDeleteRepayment }: ProjectRepaymentsSummaryProps) {
  return (
    <div className="border-t pt-3 space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Intérêts (bruts)</span>
        <span>
          <span className="font-medium text-gain">{formatCurrency(p.interest_earned ?? 0)}</span>
          <span className="text-muted-foreground"> / {formatCurrency(p.projected_interest_gross ?? 0)}</span>
        </span>
      </div>
      {(p.projected_interest_gross ?? 0) > 0 && (
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gain rounded-full transition-all"
            style={{
              width: `${Math.min(100, ((p.interest_earned ?? 0) / (p.projected_interest_gross ?? 1)) * 100)}%`,
            }}
          />
        </div>
      )}
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Total reçu (brut, capital + intérêts)</span>
        <span className="font-medium">{formatCurrency(p.total_received)}</span>
      </div>
      {p.repayments && p.repayments.length > 0 && (
        <div className="space-y-1">
          {p.repayments.slice(0, 3).map((r) => (
            <div key={r.id} className="flex items-center justify-between text-xs group">
              <span className="text-muted-foreground">
                {new Date(r.payment_date).toLocaleDateString('fr-FR')} — {PAYMENT_TYPE_LABELS[r.payment_type]}
              </span>
              <span className="flex items-center gap-1">
                <span className="font-medium text-gain">+{formatCurrency(r.amount)}</span>
                <button
                  aria-label="Supprimer ce versement"
                  onClick={() => onDeleteRepayment(r.id)}
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            </div>
          ))}
          {p.repayments.length > 3 && (
            <p className="text-xs text-muted-foreground">+ {p.repayments.length - 3} autre(s)</p>
          )}
        </div>
      )}
    </div>
  )
}
