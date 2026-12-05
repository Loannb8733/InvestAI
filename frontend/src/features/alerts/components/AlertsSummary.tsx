import { AlertTriangle, Bell, CheckCircle, Clock } from 'lucide-react'
import SpotlightGroup from '@/components/ui/spotlight-group'
import StatCard from '@/components/ui/stat-card'
import type { AlertSummary } from '../types'

const fmtCount = (n: number) => Math.round(n).toString()

export default function AlertsSummary({ summary }: { summary: AlertSummary }) {
  return (
    <SpotlightGroup className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard className="spot-card" label="Total alertes" icon={Bell} value={summary.total_alerts} format={fmtCount} hint="Alertes configurées" />
      <StatCard className="spot-card" label="Actives" icon={CheckCircle} value={summary.active_alerts} format={fmtCount} hint="Alertes en surveillance" />
      <StatCard className="spot-card" label="Aujourd'hui" icon={Clock} value={summary.triggered_today} format={fmtCount} hint="Déclenchées aujourd'hui" />
      <StatCard className="spot-card" label="Total déclenché" icon={AlertTriangle} value={summary.total_triggers} format={fmtCount} hint="Nombre total de déclenchements" />
    </SpotlightGroup>
  )
}
