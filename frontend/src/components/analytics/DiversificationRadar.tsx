import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, CheckCircle2, Globe, Building2, TrendingUp, TrendingDown } from 'lucide-react'
import { ResponsiveRadar } from '@nivo/radar'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import type { ConcentrationAxis, ProjectAudit } from '@/features/crowdfunding/auditTypes'

const IMPACT_CONFIG = {
  ameliore: { label: 'Améliore la diversification', color: 'bg-gain', icon: CheckCircle2 },
  neutre: { label: 'Impact neutre', color: 'bg-warning', icon: AlertTriangle },
  degrade: { label: 'Dégrade la diversification', color: 'bg-loss', icon: TrendingDown },
} as const

const PERCENT = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 })
const pct = (value: number) => PERCENT.format(value / 100)
const level = (value: number) => (value > 60 ? 'bg-loss' : value > 30 ? 'bg-warning' : 'bg-gain')

function readAxis(raw: ConcentrationAxis | number | undefined) {
  if (typeof raw === 'number') return { value: Math.round(raw * 100), detail: undefined }
  return { value: Math.round((raw?.score ?? 0) * 100), detail: raw?.detail }
}

function correlationText(value: number) {
  if (value > 60) return 'Forte corrélation : allocation réduite recommandée'
  if (value > 30) return 'Corrélation modérée : allocation légèrement ajustée'
  return 'Faible corrélation : bonne diversification'
}

export default function DiversificationRadar({ audit }: { audit: ProjectAudit }) {
  const { theme, color } = useNivoTheme()
  const { diversification_impact, correlation_score, portfolio_concentration } = audit

  if (!diversification_impact && correlation_score == null) return null

  const impact = diversification_impact as keyof typeof IMPACT_CONFIG
  const config = IMPACT_CONFIG[impact] || IMPACT_CONFIG.neutre
  const Icon = config.icon

  const concentration = portfolio_concentration ?? {}
  const axes = [
    { axis: 'Géographie', ...readAxis(concentration.geographic), icon: Globe },
    { axis: 'Type d’actif', ...readAxis(concentration.asset_type), icon: Building2 },
    { axis: 'Rendement/risque', ...readAxis(concentration.risk_return), icon: TrendingUp },
  ]
  const correlationPct = correlation_score != null ? Math.round(correlation_score * 100) : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Diversification par rapport à ton portefeuille
          </span>
          <Badge className={`${config.color} text-white`}>
            <Icon className="h-3 w-3 mr-1" />
            {config.label}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <div className="h-[250px]" aria-hidden="true">
              <ResponsiveRadar
                data={axes.map(({ axis, value }) => ({ axis, value }))}
                keys={['value']}
                indexBy="axis"
                theme={theme}
                maxValue={100}
                margin={{ top: 28, right: 36, bottom: 28, left: 36 }}
                gridLevels={5}
                gridShape="circular"
                gridLabelOffset={12}
                colors={[color('--chart-4')]}
                fillOpacity={0.2}
                borderWidth={2}
                borderColor={{ from: 'color' }}
                dotSize={6}
                dotColor={color('--chart-4')}
                dotBorderWidth={2}
                dotBorderColor={color('--background')}
                enableDotLabel={false}
                isInteractive
                motionConfig="gentle"
                sliceTooltip={({ index, data }) => (
                  <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                    <p className="text-sm font-medium">{index}</p>
                    <p className="mt-0.5 font-mono text-sm tabular-nums text-muted-foreground">
                      {pct(Number(data[0]?.value))}
                    </p>
                  </div>
                )}
              />
            </div>
            <p className="text-xs text-center text-muted-foreground mt-1">Concentration actuelle par axe</p>
          </div>

          <div className="space-y-4">
            {correlationPct != null && (
              <div>
                <p className="text-sm font-medium mb-2">Score de corrélation</p>
                <div className="flex items-center gap-3">
                  <div
                    className="flex-1 h-3 bg-muted rounded-full overflow-hidden"
                    role="progressbar"
                    aria-valuenow={correlationPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Score de corrélation : ${pct(correlationPct)}`}
                  >
                    <div className={`h-full rounded-full transition-all ${level(correlationPct)}`} style={{ width: `${correlationPct}%` }} />
                  </div>
                  <span className="text-sm font-bold w-12 text-right">{pct(correlationPct)}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{correlationText(correlationPct)}</p>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-sm font-medium">Détail par axe</p>
              {axes.map((item) => (
                <div key={item.axis}>
                  <div className="flex items-center gap-2">
                    <item.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm w-32">{item.axis}</span>
                    <div
                      className="flex-1 h-2 bg-muted rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={item.value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Concentration ${item.axis} : ${pct(item.value)}`}
                    >
                      <div className={`h-full rounded-full ${level(item.value)}`} style={{ width: `${item.value}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground w-10 text-right">{pct(item.value)}</span>
                  </div>
                  {item.detail && <p className="text-xs text-muted-foreground ml-6">{item.detail}</p>}
                </div>
              ))}
            </div>

            {audit.suggested_investment != null && impact === 'degrade' && (
              <div className="bg-warning/10 border border-warning rounded-lg p-3">
                <p className="text-sm">
                  <AlertTriangle className="h-4 w-4 inline mr-1" />
                  Cette corrélation réduit l’allocation suggérée : le calcul est détaillé dans les points de vigilance.
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
