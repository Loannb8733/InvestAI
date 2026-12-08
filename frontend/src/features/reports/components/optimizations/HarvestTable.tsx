import { Badge } from '@/components/ui/badge'
import { formatPercent } from '@/lib/utils'
import type { HarvestRow } from '../../types'
import { money } from './format'

const ASSET_TYPE_LABELS: Record<string, string> = {
  crypto: 'Crypto',
  stock: 'Action',
  etf: 'ETF',
  real_estate: 'Immobilier',
  bond: 'Obligation',
  crowdfunding: 'Financement participatif',
  other: 'Autre',
}

export default function HarvestTable({ rows }: { rows: HarvestRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b">
            <th scope="col" className="text-left p-2">Actif</th>
            <th scope="col" className="text-right p-2">Prix de revient moyen</th>
            <th scope="col" className="text-right p-2">Prix actuel</th>
            <th scope="col" className="text-right p-2">Valeur</th>
            <th scope="col" className="text-right p-2">Moins-value</th>
            <th scope="col" className="text-right p-2">%</th>
            <th scope="col" className="text-right p-2">Économie d’impôt</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((op) => (
            <tr key={op.symbol} className="border-b last:border-b-0">
              <td className="p-2">
                <span className="font-medium">{op.symbol}</span>
                <Badge variant="outline" className="ml-1 text-xs">{ASSET_TYPE_LABELS[op.asset_type] ?? op.asset_type}</Badge>
              </td>
              <td className="text-right p-2">{money(op.avg_buy_price)}</td>
              <td className="text-right p-2">{money(op.current_price)}</td>
              <td className="text-right p-2">{money(op.current_value)}</td>
              <td className="text-right p-2 text-loss font-medium">{money(op.unrealized_loss)}</td>
              <td className="text-right p-2 text-loss">{formatPercent(op.unrealized_loss_pct, 1)}</td>
              <td className={`text-right p-2 ${op.displayedSaving && op.displayedSaving > 0 ? 'text-gain' : 'text-muted-foreground'}`}>
                {op.displayedSaving !== null ? money(op.displayedSaving) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
