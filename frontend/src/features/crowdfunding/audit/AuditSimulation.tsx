import type { ReactNode } from 'react'
import { Banknote, Calculator, Calendar, Percent, TrendingUp, Wallet } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { euros, pct } from './format'
import type { ProjectAudit } from '../auditTypes'

type Simulation = NonNullable<ProjectAudit['investment_simulation']>

function DetailRow({ label, value, className = 'font-medium' }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={className}>{value}</span>
    </div>
  )
}

export default function AuditSimulation({ sim }: { sim: Simulation }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          Simulation d'investissement
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-accent text-xs mb-1">
                <Wallet className="h-3 w-3" />
                Investissement suggéré
              </div>
              <p className="text-2xl font-serif font-medium text-accent">
                {formatCurrency(sim.investment_amount)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                minimum {euros(100)} obligatoire
              </p>
            </div>
            <div className="bg-gain/10 border border-gain/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gain text-xs mb-1">
                <TrendingUp className="h-3 w-3" />
                Gain net estimé
              </div>
              <p className="text-2xl font-serif font-medium text-gain">
                +{formatCurrency(sim.net_interest)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                après prélèvement forfaitaire unique
              </p>
            </div>
            <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-accent text-xs mb-1">
                <Banknote className="h-3 w-3" />
                Total récupéré
              </div>
              <p className="text-2xl font-serif font-medium text-accent">
                {formatCurrency(sim.total_at_end)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                capital + intérêts nets
              </p>
            </div>
            <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-warning text-xs mb-1">
                <Percent className="h-3 w-3" />
                ROI net
              </div>
              <p className="text-2xl font-serif font-medium text-warning">
                {pct(sim.roi_net_percent)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                sur {sim.duration_months} mois
              </p>
            </div>
          </div>

          <div className="bg-muted/30 rounded-lg p-4">
            <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Détail de la simulation
            </h4>
            <div className="grid gap-2 text-sm">
              <DetailRow label="Montant investi" value={formatCurrency(sim.investment_amount)} />
              <DetailRow label="Taux annuel (TRI)" value={pct(sim.tri_percent)} />
              <DetailRow label="Durée estimée" value={<>{sim.duration_months} mois</>} />
              <div className="border-t border-muted pt-2 mt-1 flex justify-between">
                <span className="text-muted-foreground">Intérêts bruts</span>
                <span className="font-medium text-gain">+{formatCurrency(sim.gross_interest)}</span>
              </div>
              <DetailRow
                label="Prélèvement forfaitaire unique"
                value={<>-{formatCurrency(sim.tax_amount)}</>}
                className="font-medium text-loss"
              />
              <DetailRow
                label="Intérêts nets"
                value={<>+{formatCurrency(sim.net_interest)}</>}
                className="font-medium text-gain"
              />
              <DetailRow label="Rendement mensuel brut" value={<>{formatCurrency(sim.monthly_gross_return)}/mois</>} />
              <div className="border-t border-muted pt-2 mt-1 flex justify-between text-base">
                <span className="font-semibold">Total récupéré</span>
                <span className="font-bold text-gain">{formatCurrency(sim.total_at_end)}</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
