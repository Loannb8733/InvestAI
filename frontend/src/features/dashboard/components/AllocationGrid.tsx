import { useNavigate } from 'react-router'
import AllocationChart from '@/components/charts/AllocationChart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Money } from '../labels'
import type { DashboardMetrics } from '../types'
import { AlertsEventsCard, RecentTransactionsCard } from './ActivityCards'
import CryptoClassChart from './CryptoClassChart'
import PlatformPieChart from './PlatformPieChart'
import SecurityBadge from './SecurityBadge'

export default function AllocationGrid({ metrics, periodLabel, money }: { metrics: DashboardMetrics; periodLabel: string; money: Money }) {
  const navigate = useNavigate()
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card elevation="raised">
        <CardHeader><CardTitle>Répartition par classe</CardTitle></CardHeader>
        <CardContent><AllocationChart data={metrics.allocation} money={money} /></CardContent>
      </Card>
      <Card elevation="raised">
        <CardHeader><CardTitle>Crypto par catégorie</CardTitle></CardHeader>
        <CardContent><CryptoClassChart assets={metrics.asset_allocation} /></CardContent>
      </Card>
      <Card elevation="raised">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Répartition par plateforme</CardTitle>
          <SecurityBadge />
        </CardHeader>
        <CardContent><PlatformPieChart onPlatformClick={(p) => { if (p) navigate(`/transactions?platform=${encodeURIComponent(p)}`) }} /></CardContent>
      </Card>
      <RecentTransactionsCard transactions={metrics.recent_transactions} periodLabel={periodLabel} money={money} />
      <AlertsEventsCard alerts={metrics.active_alerts} events={metrics.upcoming_events} money={money} />
    </div>
  )
}
