import type { UseQueryResult } from '@tanstack/react-query'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AlertTriangle, Calendar, Loader2, Shield } from 'lucide-react'
import type { GoalProjection } from '../types'
import { probBadge } from './badges'
import { ProjectionCurve } from './ProjectionCurve'
import { money } from './scenario'

const MARKET: Record<string, string> = { Bear: 'baissier', Normal: 'normal', Bull: 'haussier' }
const NEVER_REACHED_MONTHS = 120
const UNLIKELY_BELOW = 50

function caption(effort: number, suggested: number, currency: string) {
  if (effort > 0) return `Projection avec ${money(effort, currency)}/mois.`
  if (suggested > 0) return `Projection avec l’effort suggéré de ${money(suggested, currency)}/mois.`
  return 'Projection sans versement mensuel.'
}

interface ProjectionChartProps {
  projection: UseQueryResult<GoalProjection>
  effort: number
  color: string
  currency: string
}

function Notice({ icon: Icon, children }: { icon: typeof Shield; children: string }) {
  return (
    <div className="flex items-start gap-2 text-xs bg-warning/10 border border-warning/20 rounded-lg p-2.5">
      <Icon className="h-3.5 w-3.5 text-warning mt-0.5 shrink-0" />
      <span className="text-warning">{children}</span>
    </div>
  )
}

export function ProjectionChart({ projection, effort, color, currency }: ProjectionChartProps) {
  const { data, isLoading, isError, isFetching, refetch } = projection

  if (isError) {
    return (
      <div role="status" className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span>Projection indisponible pour le moment.</span>
        <Button variant="outline" size="sm" aria-label="Réessayer la projection" disabled={isFetching} onClick={() => refetch()}>
          Réessayer
        </Button>
      </div>
    )
  }
  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        {probBadge(data.probability_label)}
        {data.gold_shield_active && (
          <Badge className="bg-warning/15 text-warning border-warning/30 gap-1">
            <Shield className="h-3 w-3" />
            Protection par l’or active
          </Badge>
        )}
        {data.eta_date && data.eta_months < NEVER_REACHED_MONTHS && (
          <Badge variant="outline" className="gap-1 text-[10px]">
            <Calendar className="h-3 w-3" />
            {`Estimation probabiliste : objectif atteint vers ${data.eta_date}`}
          </Badge>
        )}
        <span className="text-xs text-muted-foreground">
          {`Contexte de marché : ${MARKET[data.regime_label] ?? data.regime_label.toLowerCase()}`}
        </span>
      </div>

      {data.alert_message && (
        <Notice icon={AlertTriangle}>
          {data.probability_on_track < UNLIKELY_BELOW
            ? 'À ce rythme, tu n’atteindras probablement pas ton objectif à temps : augmente ton effort mensuel.'
            : 'Tenir ta date limite reste incertain à ce rythme.'}
        </Notice>
      )}
      {data.gold_shield_advice && (
        <Notice icon={Shield}>Marché agité : renforcer la part d’or peut stabiliser ta trajectoire.</Notice>
      )}

      <p className="text-xs text-muted-foreground">
        {caption(effort, data.rmc_with_returns, currency)}
      </p>
      {data.curve.length === 0 ? (
        <p className="text-sm text-muted-foreground">Pas encore assez de données pour tracer une projection.</p>
      ) : (
        <ProjectionCurve curve={data.curve} color={color} currency={currency} />
      )}
    </div>
  )
}
