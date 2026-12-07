import { formatCurrency } from '@/lib/utils'
import type { Goal } from '../types'

const STRATEGY_PARAMS: Record<string, { label: string; returnPct: number; allocation: string; color: string }> = {
  conservative: { label: 'Conservateur', returnPct: 5, allocation: '80% Or/Stables · 20% BTC', color: 'oklch(var(--chart-5))' },
  moderate: { label: 'Modéré', returnPct: 8, allocation: '40% Or/Stables · 60% Alpha', color: 'oklch(var(--chart-2))' },
  aggressive: { label: 'Agressif', returnPct: 12, allocation: '10% Stables · 90% Alpha', color: 'oklch(var(--chart-1))' },
}

function monthsToTarget(current: string, target: string, monthlyDca: number, annualReturn: number): number {
  if (current >= target) return 0
  if (monthlyDca <= 0 && annualReturn <= 0) return Infinity
  const r = annualReturn / 12
  if (r <= 0) return Math.ceil((Number(target) - Number(current)) / monthlyDca)
  let balance = Number(current)
  for (let m = 1; m <= 600; m++) {
    balance = balance * (1 + r) + monthlyDca
    if (balance >= Number(target)) return m
  }
  return 600
}

export function ScenarioCard({ goal }: { goal: Goal }) {
  const monthlyDca = 300
  const strategies = ['conservative', 'moderate', 'aggressive'] as const

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground font-medium">
        Scénarios avec {formatCurrency(monthlyDca)}/mois de DCA
      </p>
      <div className="grid grid-cols-3 gap-2">
        {strategies.map((s) => {
          const params = STRATEGY_PARAMS[s]
          const months = monthsToTarget(goal.current_amount, goal.target_amount, monthlyDca, params.returnPct / 100)
          const years = Math.floor(months / 12)
          const remainingMonths = months % 12
          const etaLabel = months >= 600 ? '>50 ans' : years > 0 ? `${years}a ${remainingMonths}m` : `${months}m`
          const isActive = goal.strategy_type === s

          return (
            <div
              key={s}
              className={`rounded-lg border p-2.5 text-center space-y-1 ${
                isActive ? 'border-primary bg-primary/5' : 'border-border/50 bg-muted/30'
              }`}
            >
              <p className="text-[10px] font-semibold" style={{ color: params.color }}>{params.label}</p>
              <p className="text-lg font-bold">{etaLabel}</p>
              <p className="text-[9px] text-muted-foreground leading-tight">{params.allocation}</p>
              <p className="text-[10px] text-muted-foreground">~{params.returnPct}%/an</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
