import { Link } from 'react-router'
import { Crosshair, ArrowRight, Target } from 'lucide-react'
import { useAllocationDrift } from '../queries'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { decimal } from '../labels'

const DRIFT_WARN = 5
const DRIFT_ALERT = 10

export default function AllocationDriftCard() {
  const { data, isLoading, isError } = useAllocationDrift()

  if (isLoading) {
    return (
      <Card elevation="raised">
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-44" />
        </CardHeader>
        <CardContent className="space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card elevation="raised">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Target className="h-4 w-4" aria-hidden />
            Allocation cible
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p role="status" className="text-sm text-muted-foreground">Allocation cible indisponible pour le moment.</p>
        </CardContent>
      </Card>
    )
  }

  if (!data?.targets) {
    return (
      <Card elevation="raised">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Target className="h-4 w-4" aria-hidden />
            Allocation cible
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Définissez une allocation cible par classe (L1, DeFi, Stablecoins…) pour
            suivre vos écarts et savoir quoi rééquilibrer.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link to="/reports?tab=strategy">
              Définir mon allocation cible
              <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden />
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  const maxDrift = data.max_drift_pct
  const severity = maxDrift >= DRIFT_ALERT ? 'alert' : maxDrift >= DRIFT_WARN ? 'warn' : 'ok'
  const rows = data.categories.filter((c) => c.current_pct > 0 || c.target_pct > 0)

  return (
    <Card elevation="raised">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Crosshair className="h-4 w-4" aria-hidden />
            Écart vs allocation cible
          </CardTitle>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-medium tabular',
              severity === 'alert' && 'bg-loss/10 text-loss',
              severity === 'warn' && 'bg-warning/10 text-warning',
              severity === 'ok' && 'bg-gain/10 text-gain'
            )}
            aria-label={`Écart maximal ${decimal(maxDrift)} points`}
          >
            max {decimal(maxDrift)} pts
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {rows.map((c) => {
          const drift = c.drift_pct
          const abs = Math.abs(drift)
          const tone =
            abs >= DRIFT_ALERT ? 'text-loss' : abs >= DRIFT_WARN ? 'text-warning' : 'text-muted-foreground'
          return (
            <div key={c.category}>
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-medium">{c.label}</span>
                <span className="tabular">
                  {decimal(c.current_pct)} % / cible {decimal(c.target_pct)} %{' '}
                  <span className={cn('font-semibold', tone)}>
                    ({drift >= 0 ? '+' : ''}
                    {decimal(drift)} pt)
                  </span>
                </span>
              </div>
              <div
                className="relative mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label={`${c.label} : ${decimal(c.current_pct)} % du portefeuille, cible ${decimal(c.target_pct)} %`}
              >
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    abs >= DRIFT_ALERT ? 'bg-loss' : abs >= DRIFT_WARN ? 'bg-warning' : 'bg-primary'
                  )}
                  style={{ width: `${Math.min(100, c.current_pct)}%` }}
                />
                <div
                  aria-hidden
                  className="absolute top-[-2px] h-[10px] w-0.5 rounded bg-foreground/70"
                  style={{ left: `${Math.min(100, c.target_pct)}%` }}
                />
              </div>
            </div>
          )
        })}
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-muted-foreground">
            Poche crypto : {formatCurrency(data.total_crypto_value)}
          </span>
          <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs tap-target">
            <Link to="/reports?tab=strategy">
              Rééquilibrer
              <ArrowRight className="ml-1 h-3 w-3" aria-hidden />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
