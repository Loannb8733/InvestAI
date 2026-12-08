import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { STATUS_COLORS, STATUS_LABELS, type CrowdfundingPerformanceItem } from '../types'
import { useMoney } from '../useMoney'
import { formatGapPts, formatRate, formatXirr, gapColorClass } from './format'
import XirrUnavailable from './XirrUnavailable'

function ProjectRow({ project: p }: { project: CrowdfundingPerformanceItem }) {
  const { money } = useMoney()
  const status = p.status === 'active' && !p.on_track ? 'delayed' : p.status
  return (
    <tr className="border-b border-border/50 last:border-0">
      <td className="py-3 max-w-[200px] truncate">
        {p.project_name || '—'}
      </td>
      <td className="py-3 text-muted-foreground">{p.platform}</td>
      <td className="py-3 text-right">{money(p.invested_amount)}</td>
      <td className="py-3 text-right">{formatRate(p.annual_rate)}</td>
      <td className="py-3 text-right tabular-nums">
        {p.realized_xirr !== null ? (
          formatXirr(p.realized_xirr)
        ) : (
          <XirrUnavailable />
        )}
      </td>
      <td className="py-3 text-right tabular-nums">
        {p.xirr_gap !== null ? (
          <span className={gapColorClass(p.xirr_gap)}>
            {formatGapPts(p.xirr_gap)}
          </span>
        ) : (
          <XirrUnavailable />
        )}
      </td>
      <td className="py-3 text-right text-gain">
        {money(p.projected_interest_gross ?? 0)}
      </td>
      <td className="py-3 text-right">{money(p.interest_earned ?? 0)}</td>
      <td className="py-3 text-center">
        <div className="flex items-center justify-center gap-2">
          <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full"
              style={{ width: `${Math.min(100, p.progress_percent)}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground w-10">
            {formatRate(p.progress_percent)}
          </span>
        </div>
      </td>
      <td className="py-3 text-center">
        <Badge variant="secondary" className={STATUS_COLORS[status]}>
          {STATUS_LABELS[status]}
        </Badge>
      </td>
    </tr>
  )
}

export default function ProjectDetailTable({ projects }: { projects: CrowdfundingPerformanceItem[] }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Détail par projet</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th scope="col" className="pb-2 font-medium">Projet</th>
                <th scope="col" className="pb-2 font-medium">Plateforme</th>
                <th scope="col" className="pb-2 font-medium text-right">Investi</th>
                <th scope="col" className="pb-2 font-medium text-right">Taux</th>
                <th scope="col" className="pb-2 font-medium text-right">XIRR réalisé</th>
                <th scope="col" className="pb-2 font-medium text-right">Écart vs contractuel</th>
                <th scope="col" className="pb-2 font-medium text-right">Projeté (brut)</th>
                <th scope="col" className="pb-2 font-medium text-right">Intérêts perçus (bruts)</th>
                <th scope="col" className="pb-2 font-medium text-center">Progression</th>
                <th scope="col" className="pb-2 font-medium text-center">Statut</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <ProjectRow key={p.id} project={p} />
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
