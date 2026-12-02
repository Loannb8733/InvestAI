import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import EmptyState from '@/components/ui/empty-state'
import { formatCurrency } from '@/lib/utils'
import { anomalyType } from '@/features/analytics/labels'
import { percent } from '@/shared/lib/numberFormat'
import { AlertTriangle, CheckCircle2, Flame } from 'lucide-react'
import { useAnomaliesImpact } from '../queries'
import type { AnomalyImpact } from '../types'

const SEVERITY_BADGE: Record<string, string> = { high: 'border-loss text-loss', medium: 'border-warning text-warning' }
const SEVERITY_LABEL: Record<string, string> = { high: 'Élevée', medium: 'Moyenne', low: 'Faible' }

function AnomaliesSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-72 mt-1" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </CardContent>
    </Card>
  )
}

function AnomalyItem({ anomaly }: { anomaly: AnomalyImpact }) {
  const impact = anomaly.impact_eur ?? 0
  const change = anomaly.price_change_percent ?? 0
  return (
    <div className="p-4 rounded-lg bg-muted/50 border">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold">{anomaly.symbol}</span>
          <Badge variant="outline" className={SEVERITY_BADGE[anomaly.severity] ?? 'border-accent text-accent'}>
            {SEVERITY_LABEL[anomaly.severity] ?? anomaly.severity}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {anomalyType(anomaly.anomaly_type)}
          </Badge>
        </div>
        <div className="text-right">
          <div className={`font-mono font-bold ${impact >= 0 ? 'text-gain' : 'text-loss'}`}>
            {impact >= 0 ? '+' : ''}{formatCurrency(impact)}
          </div>
          <div className="text-xs text-muted-foreground">
            {percent(change, 1, true)}
          </div>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{anomaly.description}</p>
      <p className="text-xs text-muted-foreground mt-1">
        Position : {formatCurrency(anomaly.position_value_eur ?? 0)} |
        Détecté : {new Date(anomaly.detected_at).toLocaleDateString('fr-FR')}
      </p>
    </div>
  )
}

export default function AnomaliesSection() {
  const { data: anomalies, isLoading, isError } = useAnomaliesImpact()

  if (isLoading) return <AnomaliesSkeleton />

  if (isError) {
    return (
      <Card className="border-warning/20">
        <CardContent className="py-6 text-center">
          <AlertTriangle className="h-8 w-8 mx-auto text-warning mb-2" />
          <p className="text-sm text-muted-foreground">Impossible de charger les anomalies</p>
        </CardContent>
      </Card>
    )
  }

  if (!anomalies || anomalies.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="Aucune anomalie détectée"
        description="Aucun mouvement inhabituel sur vos positions pour le moment."
      />
    )
  }

  const totalNegativeImpact = anomalies.reduce((sum, a) => sum + (a.impact_eur < 0 ? a.impact_eur : 0), 0)

  return (
    <div className="space-y-4">
      {totalNegativeImpact < 0 && (
        <Card elevation="raised" className="border-warning/20">
          <CardContent className="pt-4 flex items-center gap-3">
            <Flame className="h-6 w-6 text-warning shrink-0" />
            <div>
              <p className="text-sm text-muted-foreground">Impact cumulé des anomalies négatives</p>
              <p className="text-2xl font-serif font-medium text-loss tabular-nums">
                {formatCurrency(totalNegativeImpact)}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card elevation="raised" className="border-warning/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Anomalies détectées
          </CardTitle>
          <CardDescription>
            Mouvements inhabituels sur vos positions avec impact en EUR
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {anomalies.map((anomaly, idx) => <AnomalyItem key={idx} anomaly={anomaly} />)}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
