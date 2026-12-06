import { Wallet } from 'lucide-react'
import { AssetIconCompact } from '@/components/ui/asset-icon'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { indexPeriodLabel, type Money } from '../labels'
import type { IndexComparison } from '../types'

interface IndicesCardProps {
  indices: IndexComparison[]
  period: number
  livePrices: Record<string, { price: number }>
  portfolioPercent: number
  money: Money
}

export default function IndicesCard({ indices, period, livePrices, portfolioPercent, money }: IndicesCardProps) {
  return (
    <Card elevation="raised">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Variation des prix BTC/ETH/SOL ({indexPeriodLabel(period)})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-6 flex-wrap">
          {indices.map((idx) => {
            const live = livePrices[idx.symbol.toUpperCase()]
            return (
              <div key={idx.symbol} className="flex items-center gap-3">
                <AssetIconCompact symbol={idx.symbol} assetType="crypto" size={32} />
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-medium">{idx.name}</p>
                    {live && <span className="inline-block h-1.5 w-1.5 rounded-full bg-gain animate-pulse" />}
                  </div>
                  <p className={`text-sm ${idx.change_percent >= 0 ? 'text-gain' : 'text-loss'}`}>{idx.change_percent >= 0 ? '▲ +' : '▼ '}{idx.change_percent.toFixed(2)}%</p>
                </div>
                <p className="text-sm text-muted-foreground ml-2">{money(live ? live.price : idx.price)}</p>
              </div>
            )
          })}
          <div className="flex items-center gap-3 border-l pl-6 ml-2">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center"><Wallet className="h-4 w-4 text-primary" /></div>
            <div>
              <p className="text-sm font-medium">Votre portefeuille</p>
              <p className={`text-sm ${portfolioPercent >= 0 ? 'text-gain' : 'text-loss'}`}>{portfolioPercent >= 0 ? '▲ +' : '▼ '}{portfolioPercent.toFixed(2)}%</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
