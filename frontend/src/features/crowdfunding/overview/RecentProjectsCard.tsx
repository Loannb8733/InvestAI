import { Link } from 'react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import type { CrowdfundingDashboard } from '../types'
import { STATUS_COLORS, STATUS_LABELS } from '../types'

export default function RecentProjectsCard({ projects }: { projects: CrowdfundingDashboard['projects'] }) {
  return (
    <Card elevation="raised">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Projets Récents</CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/crowdfunding/projects">Voir tout</Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {projects.slice(0, 5).map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between border-b border-border pb-3 last:border-0 last:pb-0"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {p.project_name || p.platform}
                </p>
                <p className="text-xs text-muted-foreground">
                  {p.platform} · {p.annual_rate}% · {p.duration_months} mois
                </p>
              </div>
              <div className="text-right ml-4">
                <p className="text-sm font-medium">{formatCurrency(p.invested_amount)}</p>
                <Badge className={`text-xs ${STATUS_COLORS[p.status]}`}>
                  {STATUS_LABELS[p.status]}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
