import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react'
import type { CrowdfundingProject } from '../types'

export type ScheduleHealth = 'none' | 'healthy' | 'warning' | 'danger'

export function getScheduleHealth(project: CrowdfundingProject): ScheduleHealth {
  const schedule = project.schedule ?? []
  if (schedule.length === 0) return 'none'
  const overdueCount = schedule.filter((s) => s.status === 'overdue').length
  const paidCount = schedule.filter((s) => s.status === 'paid').length
  if (overdueCount > 0) return 'danger'
  if (paidCount > 0) return 'healthy'
  return 'warning'
}

export const HEALTH_CONFIG: Record<ScheduleHealth, { dot: string; label: string; icon: typeof CheckCircle2 }> = {
  none: { dot: 'bg-muted-foreground', label: 'Pas d\'échéancier', icon: Clock },
  healthy: { dot: 'bg-gain', label: 'À jour', icon: CheckCircle2 },
  warning: { dot: 'bg-warning', label: 'En attente', icon: Clock },
  danger: { dot: 'bg-loss', label: 'Retard détecté', icon: AlertTriangle },
}

function byStartDate(direction: 1 | -1) {
  return (a: CrowdfundingProject, b: CrowdfundingProject) => {
    if (!a.start_date || !b.start_date) return Number(!a.start_date) - Number(!b.start_date)
    return direction * a.start_date.localeCompare(b.start_date)
  }
}

export function trierEtFiltrer(
  projects: CrowdfundingProject[],
  statusFilter: string,
  sortBy: string,
): CrowdfundingProject[] {
  const list = statusFilter === 'all' ? [...projects] : projects.filter((p) => p.status === statusFilter)
  switch (sortBy) {
    case 'amount_desc': return list.sort((a, b) => Number(b.invested_amount) - Number(a.invested_amount))
    case 'amount_asc': return list.sort((a, b) => Number(a.invested_amount) - Number(b.invested_amount))
    case 'rate_desc': return list.sort((a, b) => Number(b.annual_rate) - Number(a.annual_rate))
    case 'rate_asc': return list.sort((a, b) => Number(a.annual_rate) - Number(b.annual_rate))
    case 'date_asc': return list.sort(byStartDate(1))
    default: return list.sort(byStartDate(-1))
  }
}
