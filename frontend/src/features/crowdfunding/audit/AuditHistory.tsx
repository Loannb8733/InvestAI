import { ChevronDown, ChevronUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ProjectAudit } from '../auditTypes'
import { auditDate, auditTitle, provenance } from './format'
import VerdictBadge from './VerdictBadge'

interface AuditHistoryProps {
  audits: ProjectAudit[] | undefined
  loading: boolean
  failed: boolean
  onRetry: () => void
  open: boolean
  onToggle: () => void
  onSelect: (audit: ProjectAudit) => void
}

function Row({ audit, onSelect }: { audit: ProjectAudit; onSelect: (audit: ProjectAudit) => void }) {
  const details = [auditDate(audit.created_at), audit.operator, provenance(audit.analysis_source)].filter(Boolean)
  return (
    <button
      type="button"
      className="w-full text-left flex items-center justify-between border-b last:border-0 hover:bg-muted/50 rounded p-2"
      onClick={() => onSelect(audit)}
    >
      <div>
        <p className="font-medium text-sm">{auditTitle(audit.project_name)}</p>
        <p className="text-xs text-muted-foreground">{audit.file_names.join(', ')}</p>
        <p className="text-xs text-muted-foreground">{details.join(' — ')}</p>
      </div>
      <div className="flex items-center gap-2">
        {audit.risk_score != null && <Badge variant="outline">{audit.risk_score}/10</Badge>}
        <VerdictBadge verdict={audit.verdict} />
      </div>
    </button>
  )
}

export default function AuditHistory({ audits, loading, failed, onRetry, open, onToggle, onSelect }: AuditHistoryProps) {
  if (loading) return <p aria-busy="true" role="status" className="text-sm text-muted-foreground">Chargement de l’historique des audits…</p>
  if (failed)
    return (
      <div role="alert" className="rounded-lg border border-loss p-3 text-sm text-loss">
        <p>Impossible de charger l’historique des audits.</p>
        <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>Réessayer</Button>
      </div>
    )
  if (!audits || audits.length === 0)
    return <p className="text-sm text-muted-foreground">Aucun audit pour l’instant. Dépose les documents d’un projet pour lancer ton premier audit.</p>
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>
          <button type="button" aria-expanded={open} onClick={onToggle} className="w-full flex items-center justify-between">
            <span>Historique des audits ({audits.length})</span>
            {open ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
        </CardTitle>
      </CardHeader>
      {open && (
        <CardContent className="space-y-2">
          {audits.map((a) => <Row key={a.id} audit={a} onSelect={onSelect} />)}
        </CardContent>
      )}
    </Card>
  )
}
