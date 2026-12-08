import { Banknote, Building2, Clock, MapPin, TrendingUp } from 'lucide-react'
import { ResponsiveRadar } from '@nivo/radar'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { formatCurrency } from '@/lib/utils'
import type { ProjectAudit } from '../auditTypes'
import AuditGuarantees from './AuditGuarantees'
import AuditSimulation from './AuditSimulation'
import AuditVerdictCard from './AuditVerdictCard'
import ProvenanceAnalyse from './ProvenanceAnalyse'
import VerdictBadge from './VerdictBadge'

function durationLabel(audit: ProjectAudit) {
  if (audit.duration_min && audit.duration_max) return `${audit.duration_min}-${audit.duration_max} mois`
  return audit.duration_max ? `${audit.duration_max} mois` : '—'
}

function kpis(audit: ProjectAudit) {
  return [
    { label: 'TRI', value: audit.tri != null ? `${audit.tri}%` : '—', icon: TrendingUp },
    { label: 'Durée', value: durationLabel(audit), icon: Clock },
    { label: 'Collecte', value: audit.collection_amount != null ? formatCurrency(audit.collection_amount) : '—', icon: Banknote },
    { label: 'Marge', value: audit.margin_percent != null ? `${audit.margin_percent}%` : '—', icon: TrendingUp },
    { label: 'LTV', value: audit.ltv != null ? `${audit.ltv}%` : '—', icon: Building2 },
    { label: 'LTC', value: audit.ltc != null ? `${audit.ltc}%` : '—', icon: Building2 },
  ]
}

export default function AuditResults({ audit }: { audit: ProjectAudit }) {
  const { theme, color } = useNivoTheme()
  const radarData = [
    { subject: 'Opérateur', score: audit.score_operator ?? 0 },
    { subject: 'Localisation', score: audit.score_location ?? 0 },
    { subject: 'Garanties', score: audit.score_guarantees ?? 0 },
    { subject: 'Rendement/Risque', score: audit.score_risk_return ?? 0 },
    { subject: 'Administratif', score: audit.score_admin ?? 0 },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-serif font-medium">{audit.project_name || 'Projet analysé'}</h2>
          <div className="flex items-center gap-3 mt-1 text-muted-foreground">
            {audit.operator && (
              <span className="flex items-center gap-1">
                <Building2 className="h-4 w-4" />
                {audit.operator}
              </span>
            )}
            {audit.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {audit.location}
              </span>
            )}
          </div>
        </div>
        <VerdictBadge verdict={audit.verdict} />
      </div>

      <ProvenanceAnalyse source={audit.analysis_source} />

      <SpotlightGroup className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        {kpis(audit).map((kpi) => (
          <Card key={kpi.label} elevation="raised" className="spot-card">
            <CardContent className="pt-4 pb-3 px-4">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <kpi.icon className="h-3 w-3" />
                {kpi.label}
              </div>
              <p className="text-lg font-bold">{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </SpotlightGroup>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card elevation="raised">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Score de Robustesse
              {audit.risk_score != null && (
                <Badge variant="outline" className="text-lg">
                  {audit.risk_score}/10
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveRadar
                data={radarData}
                keys={['score']}
                indexBy="subject"
                theme={theme}
                maxValue={10}
                margin={{ top: 28, right: 36, bottom: 28, left: 36 }}
                gridLevels={5}
                gridShape="circular"
                gridLabelOffset={12}
                colors={[color('--chart-2')]}
                fillOpacity={0.3}
                borderWidth={2}
                borderColor={{ from: 'color' }}
              />
            </div>
          </CardContent>
        </Card>

        <AuditVerdictCard audit={audit} />
      </div>

      {audit.investment_simulation && <AuditSimulation sim={audit.investment_simulation} />}

      {audit.guarantees.length > 0 && <AuditGuarantees audit={audit} />}
    </div>
  )
}
