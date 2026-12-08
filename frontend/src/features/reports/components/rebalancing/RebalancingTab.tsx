import { Card, CardContent } from '@/components/ui/card'
import { useRebalancing } from '../../useRebalancing'
import AllocationChart from './AllocationChart'
import DriftTable from './DriftTable'
import RebalanceOrders from './RebalanceOrders'
import TargetAllocationCard from './TargetAllocationCard'

export default function RebalancingTab() {
  const rebalancing = useRebalancing()
  const { data } = rebalancing

  return (
    <div className="space-y-6">
      <TargetAllocationCard {...rebalancing} />

      {data && (
        <>
          <AllocationChart data={data} />

          <DriftTable categories={data.categories} />

          {data.orders.length > 0 && (
            <RebalanceOrders data={data} exporting={rebalancing.exporting} onExport={rebalancing.handleExportPDF} />
          )}

          {data.orders.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Votre portefeuille est déjà aligné avec la cible. Aucun rééquilibrage nécessaire.
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
