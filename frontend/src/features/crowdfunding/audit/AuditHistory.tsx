import { ChevronDown, ChevronUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ProjectAudit } from '../auditTypes'
import VerdictBadge from './VerdictBadge'

interface AuditHistoryProps {
  audits: ProjectAudit[]
  open: boolean
  onToggle: () => void
  onSelect: (audit: ProjectAudit) => void
}

export default function AuditHistory({ audits, open, onToggle, onSelect }: AuditHistoryProps) {
  return (
    <Card elevation="raised">
      <CardHeader className="cursor-pointer" onClick={onToggle}>
        <CardTitle className="flex items-center justify-between">
          <span>Historique des audits ({audits.length})</span>
          {open ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </CardTitle>
      </CardHeader>
      {open && (
        <CardContent className="space-y-2">
          {audits.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between border-b last:border-0 pb-2 last:pb-0 cursor-pointer hover:bg-muted/50 rounded p-2 -mx-2"
              onClick={() => onSelect(a)}
            >
              <div>
                <p className="font-medium text-sm">{a.project_name || a.file_names[0]}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(a.created_at).toLocaleDateString('fr-FR')}
                  {a.operator && ` — ${a.operator}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {a.risk_score != null && <Badge variant="outline">{a.risk_score}/10</Badge>}
                <VerdictBadge verdict={a.verdict} />
              </div>
            </div>
          ))}
        </CardContent>
      )}
    </Card>
  )
}
