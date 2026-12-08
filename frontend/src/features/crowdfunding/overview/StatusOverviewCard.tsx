import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { CrowdfundingDashboard } from '../types'

export default function StatusOverviewCard({ dashboard: d }: { dashboard: CrowdfundingDashboard }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Statut des Projets</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {[
          { label: 'En levée', count: d.funding_count, color: 'bg-warning' },
          { label: 'Actifs', count: d.active_count, color: 'bg-gain' },
          { label: 'Terminés', count: d.completed_count, color: 'bg-accent' },
          { label: 'En retard', count: d.delayed_count, color: 'bg-warning' },
          { label: 'Défaut', count: d.defaulted_count, color: 'bg-loss' },
        ]
          .filter((s) => s.count > 0)
          .map((s) => (
            <div key={s.label} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`h-2 w-2 rounded-full ${s.color}`} />
                <span className="text-sm">{s.label}</span>
              </div>
              <Badge variant="secondary">{s.count}</Badge>
            </div>
          ))}
      </CardContent>
    </Card>
  )
}
