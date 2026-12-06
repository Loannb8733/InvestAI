import { ArrowDownRight, ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react'
import { AssetIconCompact } from '@/components/ui/asset-icon'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPercent } from '@/lib/utils'
import type { Money } from '../labels'
import type { Performer } from '../types'

interface PerformerListProps {
  kind: 'top' | 'worst'
  items: Performer[]
  livePrices: Record<string, unknown>
  privacyMode: boolean
  money: Money
}

function PerformerList({ kind, items, livePrices, privacyMode, money }: PerformerListProps) {
  const gain = kind === 'top'
  const Arrow = gain ? ArrowUpRight : ArrowDownRight
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={`${kind}-${item.symbol}-${index}`} className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AssetIconCompact symbol={item.symbol} name={item.name ?? undefined} assetType={item.asset_type} size={36} />
            <div>
              <div className="flex items-center gap-1.5"><p className="font-medium text-sm">{item.symbol}</p>{livePrices[item.symbol.toUpperCase()] ? <span className="inline-block h-1.5 w-1.5 rounded-full bg-gain animate-pulse" /> : null}</div>
              <p className="text-xs text-muted-foreground">{money(item.current_value)}</p>
            </div>
          </div>
          <div className={`flex items-center ${gain ? 'text-gain' : 'text-loss'}`}><Arrow className="h-4 w-4 mr-1" /><span className="font-medium">{gain ? '+' : '-'}{privacyMode ? '••••' : formatPercent(Math.abs(item.gain_loss_percent))}</span></div>
        </div>
      ))}
    </div>
  )
}

interface PerformersCardsProps {
  top: Performer[]
  worst: Performer[]
  periodLabel: string
  livePrices: Record<string, unknown>
  privacyMode: boolean
  money: Money
}

export default function PerformersCards({ top, worst, periodLabel, ...list }: PerformersCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card elevation="raised">
        <CardHeader>
          <CardTitle className="text-gain flex items-center gap-2"><TrendingUp className="h-5 w-5" />Meilleures performances <span className="text-xs font-normal text-muted-foreground">({periodLabel})</span></CardTitle>
        </CardHeader>
        <CardContent>
          {top.length > 0 ? <PerformerList kind="top" items={top} {...list} /> : (<p className="text-muted-foreground text-center py-4">Aucun actif en gain</p>)}
        </CardContent>
      </Card>
      <Card elevation="raised">
        <CardHeader>
          <CardTitle className="text-loss flex items-center gap-2"><TrendingDown className="h-5 w-5" />Moins bonnes performances <span className="text-xs font-normal text-muted-foreground">({periodLabel})</span></CardTitle>
        </CardHeader>
        <CardContent>
          {worst.length > 0 ? <PerformerList kind="worst" items={worst} {...list} /> : (<p className="text-muted-foreground text-center py-4">Aucun actif en perte</p>)}
        </CardContent>
      </Card>
    </div>
  )
}
