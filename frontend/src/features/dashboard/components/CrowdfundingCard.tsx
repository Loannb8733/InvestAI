import { useNavigate } from 'react-router'
import { Landmark } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { counted } from '@/lib/utils'
import { pct, type Money } from '../labels'
import type { CrowdfundingSummary } from '../types'

export default function CrowdfundingCard({ summary, money }: { summary: CrowdfundingSummary; money: Money }) {
  const navigate = useNavigate()
  return (
    <Card elevation="interactive" className="hover:bg-muted/50 transition-colors" onClick={() => navigate('/crowdfunding')}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Landmark className="h-4 w-4 text-accent" />
          Crowdfunding
          <Badge variant="outline" className="ml-auto text-[10px]">
            {counted(summary.active_count, 'actif', 'actifs')}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Total investi</p>
            <p className="text-lg font-bold">{money(summary.total_invested)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Rendement projeté/an</p>
            <p className="text-lg font-bold text-gain">+{money(summary.projected_annual_interest)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Taux moyen</p>
            <p className="text-lg font-bold">{pct(summary.weighted_average_rate ?? 0)}</p>
          </div>
        </div>
        {summary.next_maturity && (
          <p className="text-xs text-muted-foreground mt-2">
            Prochaine échéance : {new Date(summary.next_maturity).toLocaleDateString('fr-FR')}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export function CrowdfundingUnavailable() {
  return (
    <Card elevation="raised">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Landmark className="h-4 w-4 text-accent" />
          Crowdfunding
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p role="status" className="text-sm text-muted-foreground">Crowdfunding indisponible pour le moment.</p>
      </CardContent>
    </Card>
  )
}
