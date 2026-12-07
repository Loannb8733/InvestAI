import { useNavigate } from 'react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Brain,
  Activity,
  AlertTriangle,
  Target,
  Loader2,
  ChevronRight,
} from 'lucide-react'
import { signedPct } from '../labels'
import { useSmartSummary } from '../queries'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/empty-state'

import HealthGauge from './HealthGauge'
import FlashCard from './FlashCard'

export default function IASummaryWidget() {
  const navigate = useNavigate()

  const { data, isLoading, error } = useSmartSummary()

  if (isLoading) {
    return (
      <Card elevation="raised">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  if (error || !data) {
    return <EmptyState variant="error" title="Analyse IA indisponible" />
  }

  const severityVariant = (s: string): 'danger' | 'warning' | 'success' => {
    if (s === 'critical') return 'danger'
    if (s === 'warning') return 'warning'
    return 'success'
  }

  const regimeLabels: Record<string, string> = {
    bullish: 'Haussier',
    bearish: 'Baissier',
    bottom: 'Creux',
    top: 'Sommet',
    unknown: '—',
  }

  const regimeVariant = (r: string | null): 'success' | 'warning' | 'danger' | 'default' => {
    if (r === 'bullish') return 'success'
    if (r === 'bottom') return 'warning'
    if (r === 'bearish' || r === 'top') return 'danger'
    return 'default'
  }

  return (
    <Card elevation="raised" className="overflow-hidden">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Brain className="h-4 w-4 text-accent" />
          Résumé IA
          {data.regime && (
            <Badge
              variant="outline"
              className={`ml-1 text-[10px] ${
                regimeVariant(data.regime) === 'success'
                  ? 'border-gain/30 text-gain bg-gain/10'
                  : regimeVariant(data.regime) === 'danger'
                    ? 'border-loss/30 text-loss bg-loss/10'
                    : regimeVariant(data.regime) === 'warning'
                      ? 'border-warning/30 text-warning bg-warning/10'
                      : ''
              }`}
            >
              {regimeLabels[data.regime] ?? data.regime}
            </Badge>
          )}
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="text-xs h-7"
          onClick={() => navigate('/intelligence/smart-insights')}
        >
          Détails
          <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-3 sm:col-span-1 flex justify-center">
            <HealthGauge score={data.health_score} status={data.health_status} />
          </div>

          <div className="col-span-3 sm:col-span-2 grid grid-cols-3 gap-2">
            <FlashCard
              icon={Target}
              label="Seuil de rentabilité"
              value={
                data.breakeven_pct != null
                  ? signedPct(data.breakeven_pct, 1)
                  : '—'
              }
              subtext="vs coût de revient"
              variant={
                data.breakeven_pct == null
                  ? 'default'
                  : data.breakeven_pct >= 0
                    ? 'success'
                    : 'danger'
              }
            />
            <FlashCard
              icon={AlertTriangle}
              label="Anomalies"
              value={String(data.anomaly_count)}
              subtext={data.anomaly_count === 0 ? 'Tout est normal' : 'À surveiller'}
              variant={
                data.anomaly_count === 0
                  ? 'success'
                  : data.anomaly_count <= 2
                    ? 'warning'
                    : 'danger'
              }
              onClick={() => navigate('/intelligence/smart-insights')}
            />
            <FlashCard
              icon={Activity}
              label="Régime"
              value={data.regime ? (regimeLabels[data.regime] ?? data.regime) : '—'}
              subtext="Marché global"
              variant={regimeVariant(data.regime ?? null)}
            />
          </div>
        </div>

        {data.top_insight && (
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={`rounded-lg border p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                    data.top_insight.severity === 'critical'
                      ? 'border-loss/30 bg-loss/5'
                      : data.top_insight.severity === 'warning'
                        ? 'border-warning/30 bg-warning/5'
                        : 'border-border/50'
                  }`}
                  onClick={() => navigate('/intelligence/smart-insights')}
                >
                  <div className="flex items-start gap-2">
                    <Brain className={`h-4 w-4 mt-0.5 shrink-0 ${
                      data.top_insight.severity === 'critical'
                        ? 'text-loss'
                        : data.top_insight.severity === 'warning'
                          ? 'text-warning'
                          : 'text-accent'
                    }`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-tight">{data.top_insight.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {data.top_insight.message}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`shrink-0 text-[9px] ${
                        severityVariant(data.top_insight.severity) === 'danger'
                          ? 'border-loss/30 text-loss'
                          : severityVariant(data.top_insight.severity) === 'warning'
                            ? 'border-warning/30 text-warning'
                            : 'border-gain/30 text-gain'
                      }`}
                    >
                      {data.top_insight.severity === 'critical'
                        ? 'Critique'
                        : data.top_insight.severity === 'warning'
                          ? 'Attention'
                          : 'Info'}
                    </Badge>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-sm">
                <p className="text-sm">{data.top_insight.message}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        <p className="text-[10px] text-muted-foreground text-right">
          Analyse du {new Date(data.generated_at).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
        </p>
      </CardContent>
    </Card>
  )
}
