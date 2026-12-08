import { Banknote, Building2, Clock, FileText, MapPin, TrendingUp } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import type { ProjectAudit } from '../auditTypes'
import AuditGuarantees from './AuditGuarantees'
import AuditScores from './AuditScores'
import AuditSimulation from './AuditSimulation'
import AuditVerdictCard from './AuditVerdictCard'
import { auditDate, auditTitle, euros, pct } from './format'
import ProvenanceAnalyse from './ProvenanceAnalyse'

function durationLabel(audit: ProjectAudit) {
  if (audit.duration_min && audit.duration_max) return `${audit.duration_min} à ${audit.duration_max} mois`
  return audit.duration_max ? `${audit.duration_max} mois` : '—'
}

function kpis(audit: ProjectAudit) {
  return [
    { label: 'TRI', value: pct(audit.tri), icon: TrendingUp },
    { label: 'Durée', value: durationLabel(audit), icon: Clock },
    { label: 'Collecte', value: euros(audit.collection_amount), icon: Banknote },
    { label: 'Marge', value: pct(audit.margin_percent), icon: TrendingUp },
    { label: 'LTV', value: pct(audit.ltv), icon: Building2 },
    { label: 'LTC', value: pct(audit.ltc), icon: Building2 },
  ]
}

export default function AuditResults({ audit }: { audit: ProjectAudit }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-medium">{auditTitle(audit.project_name)}</h2>
        <div className="flex flex-wrap items-center gap-3 mt-1 text-muted-foreground">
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
          <span className="flex items-center gap-1">
            <FileText className="h-4 w-4" />
            {`Analysé le ${auditDate(audit.created_at)} — ${audit.file_names.join(', ')}`}
          </span>
        </div>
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
        <AuditScores audit={audit} />
        <AuditVerdictCard audit={audit} />
      </div>

      {audit.investment_simulation && audit.verdict !== 'NE_PAS_INVESTIR' && (
        <AuditSimulation sim={audit.investment_simulation} />
      )}

      {audit.guarantees.length > 0 && <AuditGuarantees audit={audit} />}
    </div>
  )
}
