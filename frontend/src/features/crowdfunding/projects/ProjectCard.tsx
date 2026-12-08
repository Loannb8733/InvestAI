import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { Trash2, Edit, Banknote, ShieldCheck, ChevronRight } from 'lucide-react'
import type { CrowdfundingProject } from '../types'
import { STATUS_COLORS, STATUS_LABELS } from '../types'
import { HEALTH_CONFIG, getScheduleHealth } from './crowdfunding-projets'
import ProjectDocuments from './ProjectDocuments'
import ProjectRepaymentsSummary from './ProjectRepaymentsSummary'
import { formatRate } from '../performance/format'
import { useMoney } from '../useMoney'

interface ProjectCardProps {
  project: CrowdfundingProject
  isSelected: boolean
  onToggle: () => void
  onAddRepayment: () => void
  onEdit: () => void
  onDelete: () => void
  onDeleteRepayment: (repaymentId: string) => void
}

export default function ProjectCard({
  project: p,
  isSelected,
  onToggle,
  onAddRepayment,
  onEdit,
  onDelete,
  onDeleteRepayment,
}: ProjectCardProps) {
  const { currency } = useMoney()
  const name = p.project_name || p.platform
  const health = getScheduleHealth(p)
  const healthCfg = HEALTH_CONFIG[health]
  const scheduleLen = p.schedule?.length ?? 0
  const paidCount = p.schedule?.filter((s) => s.status === 'paid').length ?? 0
  const overdueCount = p.schedule?.filter((s) => s.status === 'overdue').length ?? 0

  return (
    <Card
      elevation="interactive"
      className={`transition-all duration-200 ${
        isSelected
          ? 'ring-2 ring-primary/50 bg-primary/2'
          : 'hover:bg-muted/30'
      }`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base truncate">
              <button type="button" className="text-left hover:underline" aria-expanded={isSelected} onClick={onToggle}>
                {name}
              </button>
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">{p.platform}</p>
            {p.description && (
              <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{p.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge className={STATUS_COLORS[p.status]}>{STATUS_LABELS[p.status]}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <p className="text-muted-foreground">Montant</p>
            <p className="font-medium">{formatCurrency(p.invested_amount, currency)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Taux</p>
            <p className="font-medium">{formatRate(p.annual_rate)} par an</p>
          </div>
          <div>
            <p className="text-muted-foreground">Durée</p>
            <p className="font-medium">{p.duration_months} mois</p>
          </div>
          <div>
            <p className="text-muted-foreground">Type</p>
            <p className="font-medium">
              {p.repayment_type === 'in_fine' ? 'In fine' : 'Amortissable'}
            </p>
          </div>
        </div>

        {p.progress_percent !== null && (p.status === 'active' || p.status === 'delayed') && (
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Progression</span>
              <span>{formatRate(p.progress_percent)}</span>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${Math.min(100, p.progress_percent)}%` }}
              />
            </div>
          </div>
        )}

        {p.projected_total_interest !== null && (
          <div className="text-sm">
            <span className="text-muted-foreground">Intérêts projetés (nets de fiscalité) : </span>
            <span className="font-medium text-gain">
              {formatCurrency(p.projected_total_interest, currency)}
            </span>
          </div>
        )}

        <ProjectDocuments project={p} />

        <ProjectRepaymentsSummary project={p} onDeleteRepayment={onDeleteRepayment} />

        {scheduleLen > 0 && (
          <button
            className={`w-full flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-all ${
              isSelected
                ? 'border-primary/30 bg-primary/5'
                : 'border-border/50 bg-muted/20 hover:bg-muted/40'
            }`}
            aria-expanded={isSelected}
            onClick={onToggle}
          >
            <div className={`w-2 h-2 rounded-full shrink-0 ${healthCfg.dot} ${health === 'danger' ? 'animate-pulse' : ''}`} />
            <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="flex-1 text-left text-muted-foreground">
              Sentinel — {paidCount}/{scheduleLen}
              {overdueCount > 0 && (
                <span className="text-loss ml-1.5">({overdueCount} retard{overdueCount > 1 ? 's' : ''})</span>
              )}
            </span>
            <ChevronRight className={`h-3 w-3 text-muted-foreground transition-transform duration-200 ${isSelected ? 'rotate-90' : ''}`} />
          </button>
        )}

        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onAddRepayment}>
            <Banknote className="h-3.5 w-3.5 mr-1" />
            + Versement
          </Button>
          <Button variant="outline" size="sm" className="flex-1" onClick={onEdit}>
            <Edit className="h-3.5 w-3.5 mr-1" />
            Modifier
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={onDelete}
            aria-label={`Supprimer ${name}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
