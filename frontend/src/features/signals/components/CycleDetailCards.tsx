import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Brain, Layers, Target } from 'lucide-react'
import { BAR_COLOR, REGIME_BADGE, REGIME_LABEL, TEXT_COLOR, sortedProbabilities } from '../regimes'
import { percent } from '@/shared/lib/numberFormat'
import type { MarketCycle } from '../types'

const SIGNAL_BOX: Record<string, string> = {
  bullish: 'border-gain/30 bg-gain/5',
  bearish: 'border-loss/30 bg-loss/5',
  top: 'border-warning/30 bg-warning/5',
  bottom: 'border-accent/30 bg-accent/5',
}

export function MarketIndicatorsCard({ signals }: { signals: MarketCycle['market_signals'] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Brain className="h-4 w-4 text-primary" />
          Indicateurs techniques (BTC)
        </CardTitle>
        <CardDescription>7 indicateurs analysés pour détecter le régime de marché</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {signals.map((sig) => (
            <div key={sig.name} className={`p-3 rounded-lg border ${SIGNAL_BOX[sig.signal] ?? 'border-muted bg-muted/20'}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium truncate">{sig.name}</span>
                <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${TEXT_COLOR[sig.signal] || TEXT_COLOR.neutral}`}>
                  {REGIME_LABEL[sig.signal] || sig.signal}
                </Badge>
              </div>
              <div className="flex items-center gap-2 mb-1.5">
                <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full ${BAR_COLOR[sig.signal] || 'bg-gray-400'}`} style={{ width: `${(sig.strength * 100).toFixed(0)}%` }} />
                </div>
                <span className="text-[10px] text-muted-foreground w-10 text-right">
                  {percent(sig.strength * 100, 0)}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-tight">{sig.description}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function AssetRegimesCard({ assets }: { assets: MarketCycle['per_asset'] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          Régime par actif
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th scope="col" className="text-left py-2 px-3 text-xs font-medium">Actif</th>
                <th scope="col" className="text-center py-2 px-3 text-xs font-medium">Régime</th>
                <th scope="col" className="text-center py-2 px-3 text-xs font-medium">Confiance</th>
                <th scope="col" className="text-left py-2 px-3 text-xs font-medium">Probabilités</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset.symbol} className="border-b last:border-0">
                  <td className="py-2 px-3">
                    <div>
                      <span className="text-sm font-medium">{asset.symbol}</span>
                      {asset.name && asset.name !== asset.symbol && (
                        <span className="text-xs text-muted-foreground ml-2">{asset.name}</span>
                      )}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-center">
                    <Badge className={REGIME_BADGE[asset.dominant_regime] || REGIME_BADGE.neutral} variant="outline">
                      {REGIME_LABEL[asset.dominant_regime] || asset.dominant_regime}
                    </Badge>
                  </td>
                  <td className="py-2 px-3 text-center text-xs">
                    {percent(asset.confidence * 100, 0)}
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex h-2 rounded-full overflow-hidden bg-muted w-32">
                      {sortedProbabilities(asset.probabilities).map(([phase, prob]) => (
                        <div
                          key={phase}
                          className={BAR_COLOR[phase] || 'bg-gray-400'}
                          style={{ width: `${(prob * 100).toFixed(0)}%` }}
                          title={`${REGIME_LABEL[phase] || phase} : ${percent(prob * 100, 0)}`}
                        />
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

export function CycleAdviceCard({ advice }: { advice: MarketCycle['cycle_advice'] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          Repères sur le cycle
        </CardTitle>
        <CardDescription>
          Ce que la phase de marché actuelle signifie et ce qu'a montré l'historique — information générale, pas un conseil en investissement
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {advice.map((adv, i) => (
            <div key={i} className={`p-4 rounded-lg border ${adv.priority === 'high' ? 'border-primary/30 bg-primary/5' : 'border-muted bg-muted/20'}`}>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant={adv.priority === 'high' ? 'default' : 'secondary'} className="text-[10px]">
                  {adv.action}
                </Badge>
                <span className="text-sm font-medium">{adv.title}</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{adv.description}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
