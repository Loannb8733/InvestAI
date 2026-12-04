import { useState } from 'react'
import EmptyState from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CalendarClock, Calculator, History, Loader2, Plus } from 'lucide-react'
import { useDecideAction, useDeleteStrategy, useRejectStrategy, useUpdateActionAmount } from '../mutations'
import { useStrategies } from '../queries'
import type { Strategy } from '../types'
import FreeStrategyDialog from './FreeStrategyDialog'
import StrategyCard, { type StrategyHandlers } from './StrategyCard'
import StrategySimulator from './StrategySimulator'

const ARCHIVED = ['COMPLETED', 'REJECTED', 'PAUSED']

function useHandlers(): StrategyHandlers {
  const reject = useRejectStrategy()
  const remove = useDeleteStrategy()
  const decide = useDecideAction()
  const amount = useUpdateActionAmount()
  return {
    onReject: (id) => reject.mutate(id),
    onDelete: (id) => remove.mutate(id),
    onDecide: (actionId, status) => decide.mutate({ actionId, status }),
    onUpdateAmount: (actionId, value) => amount.mutate({ actionId, amount: value }),
  }
}

function Cards({ strategies, handlers }: { strategies: Strategy[]; handlers: StrategyHandlers }) {
  return strategies.map((s) => <StrategyCard key={s.id} strategy={s} {...handlers} />)
}

export default function StrategiesSection() {
  const [createOpen, setCreateOpen] = useState(false)
  const [simulatorOpen, setSimulatorOpen] = useState(false)
  const { data: strategies = [], isLoading } = useStrategies()
  const handlers = useHandlers()

  const proposed = strategies.filter((s) => s.status === 'PROPOSED')
  const active = strategies.filter((s) => s.status === 'ACTIVE')
  const archived = strategies.filter((s) => ARCHIVED.includes(s.status))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-primary" />
            Stratégies programmées
          </h2>
          <p className="text-sm text-muted-foreground">
            Choisissez une règle et ses paramètres : le simulateur calcule l'échéancier qui en découle. Simulation,
            pas un conseil en investissement.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Stratégie libre
          </Button>
          <Button onClick={() => setSimulatorOpen(true)}>
            <Calculator className="h-4 w-4 mr-2" />
            Simuler une stratégie
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {proposed.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <History className="h-5 w-5 text-muted-foreground" />
            Anciennes suggestions automatiques
            <Badge variant="secondary">{proposed.length}</Badge>
          </h3>
          <p className="text-sm text-muted-foreground">
            Générées par une version précédente, elles ne sont plus mises à jour. Archivez-les ou programmez votre
            propre règle avec le simulateur.
          </p>
          <Cards strategies={proposed} handlers={handlers} />
        </div>
      )}

      {active.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold">Stratégies actives</h3>
          <Cards strategies={active} handlers={handlers} />
        </div>
      )}

      {!isLoading && strategies.length === 0 && (
        <EmptyState
          icon={CalendarClock}
          title="Aucune stratégie programmée"
          description="Choisissez un modèle (achat périodique, VCA, paliers de prise de profits, rééquilibrage), fixez vos paramètres et visualisez l'échéancier avant de l'enregistrer."
          action={
            <Button onClick={() => setSimulatorOpen(true)}>
              <Calculator className="h-4 w-4 mr-2" />
              Simuler une stratégie
            </Button>
          }
        />
      )}

      {archived.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-muted-foreground">Historique</h3>
          <Cards strategies={archived} handlers={handlers} />
        </div>
      )}

      <StrategySimulator open={simulatorOpen} onOpenChange={setSimulatorOpen} />
      <FreeStrategyDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
