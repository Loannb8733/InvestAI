import { FileText, Loader2, TrendingDown, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CRYPTO_CLASS_LABELS } from '@/lib/constants'
import { formatCurrency } from '@/lib/utils'
import type { RebalanceOrder, RebalancingData } from '../../types'

function OrderRow({ order }: { order: RebalanceOrder }) {
  return (
    <div
      className={`flex items-center justify-between p-3 rounded-lg border ${
        order.action === 'sell'
          ? 'border-loss bg-loss dark:border-loss dark:bg-loss/30'
          : 'border-gain bg-gain dark:border-gain dark:bg-gain/30'
      }`}
    >
      <div className="flex items-center gap-3">
        {order.action === 'sell' ? (
          <TrendingDown className="h-5 w-5 text-loss" />
        ) : (
          <TrendingUp className="h-5 w-5 text-gain" />
        )}
        <div>
          <span className="font-medium">
            {order.action === 'sell' ? 'Vendre' : 'Acheter'}
          </span>
          <span className="text-muted-foreground ml-2">
            {CRYPTO_CLASS_LABELS[order.category] || order.category}
          </span>
        </div>
      </div>
      <div className="text-right">
        <div className="font-semibold">{formatCurrency(order.amount_eur)}</div>
        {order.action === 'sell' && order.estimated_tax > 0 && (
          <div className="text-xs text-muted-foreground">
            PV latente : {formatCurrency(order.estimated_gain)} · Impôt : {formatCurrency(order.estimated_tax)}
          </div>
        )}
      </div>
    </div>
  )
}

function Total({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="text-center">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className={`text-lg font-semibold${tone}`}>
        {formatCurrency(value)}
      </div>
    </div>
  )
}

interface Props {
  data: RebalancingData
  exporting: boolean
  onExport: () => void
}

export default function RebalanceOrders({ data, exporting, onExport }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ordres de rééquilibrage suggérés</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3">
          {data.orders.map((order, i) => (
            <OrderRow key={i} order={order} />
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-4 pt-3 border-t">
          <Total label="Total ventes" value={data.total_sell_amount} tone=" text-loss" />
          <Total label="Total achats" value={data.total_buy_amount} tone=" text-gain" />
          <Total label="PV latente estimée" value={data.total_estimated_gain} tone="" />
          <Total label="Coût fiscal (PFU 30%)" value={data.total_estimated_tax} tone=" text-warning" />
        </div>

        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg text-sm">
          <span>Score de diversification (HHI)</span>
          <div className="flex items-center gap-4">
            <span>
              Avant : <strong>{data.hhi_before.toFixed(0)}</strong>
            </span>
            <span className="text-muted-foreground">→</span>
            <span>
              Après : <strong className={
                data.hhi_after < data.hhi_before ? 'text-gain' : 'text-warning'
              }>{data.hhi_after.toFixed(0)}</strong>
            </span>
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={onExport}
            disabled={exporting}
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <FileText className="h-4 w-4 mr-2" />
            )}
            Exporter en PDF
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
