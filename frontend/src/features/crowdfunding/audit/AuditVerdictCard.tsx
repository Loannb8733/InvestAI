import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import type { ProjectAudit } from '../auditTypes'
import VerdictBadge from './VerdictBadge'

export default function AuditVerdictCard({ audit }: { audit: ProjectAudit }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Verdict et allocation</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <VerdictBadge verdict={audit.verdict} />
          {audit.verdict === 'NE_PAS_INVESTIR' ? (
            <p className="text-sm text-muted-foreground">Aucun montant suggéré : le verdict est de ne pas investir.</p>
          ) : (
            audit.suggested_investment != null && (
              <div>
                <p className="text-sm text-muted-foreground">Allocation suggérée</p>
                <p className="text-2xl font-serif font-medium text-accent">{formatCurrency(audit.suggested_investment)}</p>
                <p className="text-xs text-muted-foreground">
                  {Number(audit.suggested_investment) > 0
                    ? 'Montant conseillé, par tranches de 100 € — calcul détaillé dans les points de vigilance'
                    : 'Rien à investir sur ce projet — raison dans les points de vigilance'}
                </p>
              </div>
            )
          )}
        </div>

        {audit.points_forts.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-gain mb-2">Points forts</h4>
            <ul className="space-y-1">
              {audit.points_forts.map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-gain mt-0.5 shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        )}

        {audit.points_vigilance.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-warning mb-2">Points de vigilance</h4>
            <ul className="space-y-1">
              {audit.points_vigilance.map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        )}

        {audit.red_flags.length > 0 && (
          <div className="rounded-lg border border-loss/30 bg-loss/5 p-3">
            <h4 className="text-sm font-medium text-loss mb-2 flex items-center gap-2">
              Signaux d’alerte
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-loss text-white text-xs font-bold">
                {audit.red_flags.length}
              </span>
            </h4>
            <ul className="space-y-1">
              {audit.red_flags.map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-loss">
                  <AlertTriangle className="h-4 w-4 text-loss mt-0.5 shrink-0" strokeWidth={1.5} />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
