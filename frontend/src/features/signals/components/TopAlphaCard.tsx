import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import EmptyState from '@/components/ui/empty-state'
import { assetClass } from '@/features/analytics/labels'
import { formatCurrency } from '@/lib/utils'
import { percent } from '@/shared/lib/numberFormat'
import { Lightbulb, ShieldAlert, Zap } from 'lucide-react'
import { useTopAlpha } from '../queries'
import { REGIME_LABEL } from '../regimes'
import type { ScoredAsset } from '../types'

function AlphaLoader() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-72 mt-1" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
        <div className="flex gap-3 mt-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </div>
      </CardContent>
    </Card>
  )
}

function Reasons({ top }: { top: ScoredAsset }) {
  return (
    <div>
      <h4 className="text-sm font-semibold mb-2">Raisons techniques</h4>
      <div className="space-y-2">
        {top.reasons.map((reason, i) => (
          <div key={i} className="flex items-center justify-between p-3 rounded-lg border">
            <div>
              <div className="text-sm font-medium">{reason.label}</div>
              <div className="text-xs text-muted-foreground">{reason.detail}</div>
            </div>
            <Badge variant={reason.score >= 20 ? 'default' : 'secondary'}>
              +{reason.score}
            </Badge>
          </div>
        ))}
        {top.reasons.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucun signal technique fort détecté.</p>
        )}
      </div>
    </div>
  )
}

function Ranking({ assets }: { assets: ScoredAsset[] }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="text-base">Classement Alpha</CardTitle>
        <CardDescription>Tous vos actifs classés par score de surperformance</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {assets.map((asset, i) => (
            <div key={asset.symbol} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-muted-foreground w-5">{i + 1}</span>
                <div>
                  <span className="font-medium">{asset.symbol}</span>
                  <span className="text-xs text-muted-foreground ml-2">{asset.name}</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`text-sm ${asset.predicted_7d_pct >= 0 ? 'text-gain' : 'text-loss'}`}>
                  {percent(asset.predicted_7d_pct, 2, true)}
                </span>
                <Badge variant={asset.score >= 60 ? 'default' : 'secondary'}>
                  {asset.score.toFixed(0)}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function scoreColor(score: number) {
  if (score >= 80) return 'text-gain'
  if (score >= 50) return 'text-warning'
  return 'text-muted-foreground'
}

export default function TopAlphaCard() {
  const { data, isLoading, isError, refetch } = useTopAlpha()

  if (isLoading) return <AlphaLoader />
  if (isError) {
    return (
      <EmptyState
        variant="error"
        icon={Zap}
        title="Impossible de charger les signaux alpha"
        description="Le serveur n'a pas répondu. Réessayez dans un instant."
        action={<Button variant="outline" size="sm" onClick={() => refetch()}>Réessayer</Button>}
      />
    )
  }
  if (!data || !data.found || !data.top_alpha) {
    return (
      <EmptyState
        icon={Zap}
        title="Aucun actif risqué détecté"
        description="L'analyse Alpha nécessite des positions en cryptomonnaies, actions ou ETF. Les stablecoins et le cash sont exclus."
      />
    )
  }

  const top = data.top_alpha
  const allScores = data.all_scores ?? []

  return (
    <div className="space-y-4">
      <Card elevation="raised">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-warning" />
                Potentiel de Sursaut
              </CardTitle>
              <CardDescription>
                Actif avec la meilleure configuration technique à court terme
              </CardDescription>
            </div>
            <div className="text-right">
              <div className={`text-3xl font-serif font-medium ${scoreColor(top.score)}`}>{top.score.toFixed(0)}</div>
              <div className="text-xs text-muted-foreground">/100</div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.concentration_risk && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-warning dark:bg-warning/30 border border-warning dark:border-warning">
              <ShieldAlert className="h-4 w-4 text-warning shrink-0" />
              <p className="text-sm text-warning dark:text-warning">
                Cet actif représente déjà {percent(top.weight_pct, 0)} de votre portefeuille :
                sa variation pèse fortement sur l'ensemble.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
            <div>
              <div className="text-lg font-bold">{top.symbol}</div>
              <div className="text-sm text-muted-foreground">{top.name}</div>
              <Badge variant="outline" className="mt-1">{assetClass(top.asset_type)}</Badge>
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Prix actuel</div>
              <div className="text-lg font-semibold">{formatCurrency(top.current_price)}</div>
              <div className={`text-sm font-medium ${top.predicted_7d_pct >= 0 ? 'text-gain' : 'text-loss'}`}>
                {percent(top.predicted_7d_pct, 2, true)} prédit à 7 jours
                {top.prediction_source === 'ema20_slope' && (
                  <span className="text-[10px] text-muted-foreground ml-1">(EMA)</span>
                )}
              </div>
            </div>
          </div>

          <Reasons top={top} />

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Lightbulb className="h-4 w-4" />
            Régime : <Badge variant="outline">{REGIME_LABEL[top.regime] || top.regime}</Badge>
            (confiance {percent(top.regime_confidence * 100, 0)})
          </div>
        </CardContent>
      </Card>

      {allScores.length > 1 && <Ranking assets={allScores} />}
    </div>
  )
}
