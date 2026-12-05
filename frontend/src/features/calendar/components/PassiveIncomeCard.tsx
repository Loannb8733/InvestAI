import { TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { formatMonthLabel, unconvertedNote } from '../format'
import type { PassiveIncome } from '../types'

function MonthlyBars({ monthly }: { monthly: PassiveIncome['monthly'] }) {
  const maxAmount = Math.max(...monthly.map((m) => m.amount), 1)
  return (
    <div className="flex items-end gap-1" role="img" aria-label="Revenus passifs mensuels sur les 12 prochains mois">
      {monthly.map((m) => (
        <div key={m.month} className="flex-1 flex flex-col items-center gap-1 min-w-0">
          <div className="w-full h-24 flex items-end justify-center">
            <div
              className="w-full max-w-[28px] rounded-t bg-gain/70"
              style={{ height: `${m.amount > 0 ? Math.max((m.amount / maxAmount) * 100, 4) : 0}%` }}
              title={`${formatMonthLabel(m.month)} : ${formatCurrency(m.amount)}`}
            />
          </div>
          <span className="text-[10px] text-muted-foreground truncate">{formatMonthLabel(m.month)}</span>
        </div>
      ))}
    </div>
  )
}

export default function PassiveIncomeCard({ income }: { income: PassiveIncome }) {
  const unconverted = income.unconverted_currencies ?? []
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-gain" />
          Revenus passifs — 12 prochains mois
        </CardTitle>
      </CardHeader>
      <CardContent>
        {income.total_12m > 0 ? (
          <>
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-2xl font-bold text-gain">+{formatCurrency(income.total_12m)}</span>
              <span className="text-sm text-muted-foreground">attendus sur 12 mois</span>
            </div>
            <MonthlyBars monthly={income.monthly} />
            <p className="text-xs text-muted-foreground mt-3">
              {`Dont ${formatCurrency(income.sources.events)} d'événements (dividendes, loyers, intérêts) et ${formatCurrency(income.sources.crowdfunding)} de coupons crowdfunding.`}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Aucun revenu passif prévu sur les 12 prochains mois. Ajoutez des événements de type
            dividende, loyer ou intérêt, ou synchronisez vos projets crowdfunding.
          </p>
        )}
        {unconverted.length > 0 && <p className="text-xs text-muted-foreground mt-2">{unconvertedNote(unconverted)}</p>}
      </CardContent>
    </Card>
  )
}
