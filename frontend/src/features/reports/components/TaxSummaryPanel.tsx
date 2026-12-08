import { useState } from 'react'
import { Receipt, TrendingDown, TrendingUp, Scale } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import SpotlightGroup from '@/components/ui/spotlight-group'
import StatCard from '@/components/ui/stat-card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils'
import { RETRY_LATER } from '@/shared/api/notify'
import { useTaxSummary } from '../queries'
import type { TaxSummaryWithRates } from '../types'

const formatRate = (rate: number) =>
  `${(rate * 100).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`

function NetHint({ data, year }: { data: TaxSummaryWithRates; year: number }) {
  if (data.exempt) {
    return <>Exonérée : cessions de l'année ≤ {formatCurrency(data.exemption_threshold ?? 305)}, aucun impôt dû</>
  }
  if (data.net_plus_value > 0) {
    const rate = data.pfu_rate === undefined ? '' : ` (${formatRate(data.pfu_rate)})`
    return (
      <>
        Prélèvement forfaitaire{rate} :{' '}
        <strong>{formatCurrency(data.pfu_total ?? data.flat_tax_30)}</strong> (impôt{' '}
        {formatCurrency(data.pfu_ir ?? data.ir_12_8)} + prélèvements sociaux{' '}
        {formatCurrency(data.pfu_ps ?? data.ps_17_2)})
      </>
    )
  }
  return <>Aucun impôt dû sur {year}</>
}

function TaxStats({ data, year }: { data: TaxSummaryWithRates; year: number }) {
  return (
    <>
      <SpotlightGroup className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          className="spot-card"
          label="Cessions imposables"
          icon={Scale}
          value={data.total_cessions}
          format={formatCurrency}
          hint={<>{data.nb_cessions} cession{data.nb_cessions > 1 ? 's' : ''} contre monnaie</>}
          static
        />
        <StatCard
          className="spot-card"
          label="Plus-values"
          icon={TrendingUp}
          value={data.total_plus_values}
          format={formatCurrency}
          static
        />
        <StatCard
          className="spot-card"
          label="Moins-values"
          icon={TrendingDown}
          value={data.total_moins_values}
          format={formatCurrency}
          static
        />
        <StatCard
          className="spot-card"
          label="Plus-value nette"
          icon={Receipt}
          value={data.net_plus_value}
          format={formatCurrency}
          hint={<NetHint data={data} year={year} />}
          static
        />
      </SpotlightGroup>
      {data.net_plus_value < 0 && (
        <p className="text-xs text-muted-foreground">
          ⚠ Les moins-values crypto ne sont <strong>pas reportables</strong> d'une année sur
          l'autre (art. 150 VH bis) : elles ne s'imputent que sur les plus-values de la même
          année. Une moins-value nette en {year} est fiscalement perdue.
        </p>
      )}
    </>
  )
}

function SummaryUnavailable({ retry, retrying }: { retry: () => void; retrying: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm" role="alert">
      <p>
        Impossible de charger ta synthèse fiscale. <span className="text-muted-foreground">{RETRY_LATER}</span>
      </p>
      <Button variant="outline" size="sm" onClick={retry} disabled={retrying}>
        Réessayer
      </Button>
    </div>
  )
}

export default function TaxSummaryPanel({ years }: { years: number[] }) {
  const [year, setYear] = useState(() => new Date().getFullYear())
  const { data, isLoading, isError, isFetching, refetch } = useTaxSummary(year)
  const options = years.includes(year) ? years : [year, ...years]

  return (
    <Card elevation="raised">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <Receipt className="h-4 w-4" aria-hidden />
              Synthèse fiscale {year}
            </CardTitle>
            <CardDescription>
              Base 2086 : cessions de crypto-actifs contre monnaie, méthode d'acquisition globale
            </CardDescription>
          </div>
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-28" aria-label="Année fiscale">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError && !data ? (
          <SummaryUnavailable retry={() => refetch()} retrying={isFetching} />
        ) : isLoading || !data ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : (
          <TaxStats data={data} year={year} />
        )}
      </CardContent>
    </Card>
  )
}
