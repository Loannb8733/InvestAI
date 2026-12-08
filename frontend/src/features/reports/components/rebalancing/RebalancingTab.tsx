import { Card, CardContent } from '@/components/ui/card'
import { useRebalancing } from '../../useRebalancing'
import AllocationChart from './AllocationChart'
import DriftTable from './DriftTable'
import RebalanceOrders from './RebalanceOrders'
import TargetAllocationCard from './TargetAllocationCard'

function Message({ children }: { children: string }) {
  return (
    <Card>
      <CardContent className="py-8 text-center text-muted-foreground">{children}</CardContent>
    </Card>
  )
}

export default function RebalancingTab() {
  const rebalancing = useRebalancing()
  const { data, currency } = rebalancing

  return (
    <div className="space-y-6">
      <TargetAllocationCard {...rebalancing} />

      {rebalancing.stale && (
        <Message>
          {rebalancing.isValid
            ? 'La cible a changé : relance le calcul pour mettre à jour le rééquilibrage.'
            : 'La cible a changé : ajuste le total à 100 % puis relance le calcul pour mettre à jour le rééquilibrage.'}
        </Message>
      )}

      {data && (
        <>
          <AllocationChart data={data} />

          <DriftTable categories={data.categories} currency={currency} />

          {data.orders.length > 0 && (
            <RebalanceOrders
              data={data}
              currency={currency}
              exporting={rebalancing.exporting}
              onExport={rebalancing.handleExportPDF}
            />
          )}

          {data.orders.length === 0 && (
            <Message>Ton portefeuille est déjà aligné avec la cible. Aucun rééquilibrage nécessaire.</Message>
          )}
        </>
      )}
    </div>
  )
}
