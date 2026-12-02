import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils'
import { clientErrorMessage } from '@/shared/api/errors'
import { percent } from '@/shared/lib/numberFormat'
import { AlertTriangle, Shield } from 'lucide-react'
import { useSignalSimulation } from '../queries'
import type { SignalValidation, StrategyRow } from '../types'

const STATUS_COLOR: Record<string, string> = { ALERTE: 'text-loss', VIGILANCE: 'text-warning' }

function SimulationResult({ result }: { result: SignalValidation }) {
  return (
    <div className="space-y-4 py-2">
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-lg border text-center">
          <p className="text-xs text-muted-foreground mb-1">Prob. de ruine actuelle</p>
          <p className="text-2xl font-serif font-medium tabular-nums">{percent(result.prob_ruin_before, 1)}</p>
          <p className="text-xs text-muted-foreground">P(+) : {percent(result.mc_before?.prob_positive, 1)}</p>
        </div>
        <div className="p-3 rounded-lg border text-center">
          <p className="text-xs text-muted-foreground mb-1">Avec {formatCurrency(result.amount_eur)}</p>
          <p className="text-2xl font-serif font-medium tabular-nums">{percent(result.prob_ruin_after, 1)}</p>
          <p className="text-xs text-muted-foreground">P(+) : {percent(result.mc_after?.prob_positive, 1)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
        <span className="text-sm font-medium">Probabilité de ruine</span>
        <Badge variant="outline">{result.risk_impact}</Badge>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span>Poids de {result.symbol} après l'achat simulé</span>
        <span className={`font-mono font-medium ${STATUS_COLOR[result.concentration_status ?? ''] ?? 'text-muted-foreground'}`}>
          {percent(result.post_purchase_weight_pct, 1)} ({result.concentration_status})
        </span>
      </div>

      <p className="text-[10px] text-muted-foreground leading-relaxed">
        Simulation statistique sur l'historique de volatilité, sans valeur prédictive : information générale,
        pas un conseil en investissement.
      </p>
    </div>
  )
}

function SimulationOutcome({ simulation }: { simulation: ReturnType<typeof useSignalSimulation> }) {
  const result = simulation.data
  if (simulation.isPending) {
    return (
      <div className="space-y-3 py-2">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      </div>
    )
  }
  if (simulation.isError) {
    return (
      <div className="py-4 text-center">
        <AlertTriangle className="h-8 w-8 mx-auto text-loss mb-2" />
        <p className="text-sm text-muted-foreground">
          {clientErrorMessage(simulation.error) ?? 'La simulation a échoué. Réessayez dans un instant.'}
        </p>
      </div>
    )
  }
  if (result && result.found === false) return <p className="text-sm text-muted-foreground py-2">{result.reason}</p>
  return result ? <SimulationResult result={result} /> : null
}

export default function SimulationDialog({ row, onClose }: { row: StrategyRow | null; onClose: () => void }) {
  const [amountInput, setAmountInput] = useState('')
  const simulation = useSignalSimulation()
  const amount = Number(amountInput.replace(',', '.'))
  const amountValid = amountInput.trim() !== '' && Number.isFinite(amount) && amount > 0

  const close = (open: boolean) => {
    if (open) return
    onClose()
    setAmountInput('')
    simulation.reset()
  }

  const run = (event: React.FormEvent) => {
    event.preventDefault()
    if (!row || !amountValid) return
    simulation.mutate({ symbol: row.symbol, amount_eur: amount })
  }

  return (
    <Dialog open={row !== null} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Simulation d'un achat hypothétique {row ? `— ${row.symbol}` : ''}
          </DialogTitle>
          <DialogDescription>
            Effet d'un montant que vous fixez sur la probabilité de ruine à 90 jours (Monte Carlo) et sur la concentration.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={run} className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <Label htmlFor="simulation-amount">Montant (€)</Label>
            <Input
              id="simulation-amount"
              inputMode="decimal"
              placeholder="Montant de votre choix"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={!amountValid || simulation.isPending}>
            Simuler
          </Button>
        </form>

        <SimulationOutcome simulation={simulation} />
      </DialogContent>
    </Dialog>
  )
}
