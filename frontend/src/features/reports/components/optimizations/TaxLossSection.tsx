import { AlertTriangle, Lightbulb, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import SharedEmptyState from '@/components/ui/empty-state'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { harvestRows } from '../../harvest'
import { useTaxLossHarvesting, useTaxSummary } from '../../queries'
import { CryptoHarvestCard, TitresHarvestCard } from './HarvestCards'
import { Loader } from './shared'

export default function TaxLossSection() {
  const { data, isLoading } = useTaxLossHarvesting()
  const fiscalYear = new Date().getFullYear()
  const { data: taxSummary } = useTaxSummary(fiscalYear)

  if (isLoading) return <Loader />

  if (!data || data.nb_candidates === 0) {
    return (
      <SharedEmptyState
        icon={TrendingUp}
        title="Aucune opportunité"
        description="Toutes vos positions sont en plus-value. Pas de tax-loss harvesting possible."
      />
    )
  }

  const { hasCrypto, netPlusValueYtd, cryptoRows, titresRows, totalSaving } = harvestRows(data.opportunities, taxSummary)

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-md bg-warning/10 border border-warning/20 px-3 py-2">
        <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
        <p className="text-[11px] text-warning dark:text-warning leading-tight">
          Le Tax-Loss Harvesting est une stratégie fiscale soumise à des règles complexes (wash-sale, règles anti-abus).
          Ces informations sont fournies à titre indicatif uniquement et ne constituent pas un conseil fiscal.
          Consultez un conseiller fiscal agréé avant toute décision.
        </p>
      </div>
      <SpotlightGroup className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Moins-values totales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-medium text-loss">{formatCurrency(data.total_harvestable)}</div>
            <p className="text-xs text-muted-foreground">{data.nb_candidates} positions</p>
          </CardContent>
        </Card>
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Economie d'impôt estimée</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-medium text-gain">{formatCurrency(totalSaving)}</div>
            <p className="text-xs text-muted-foreground">
              Flat tax 30 % — plafonnée selon le régime fiscal FR
              {hasCrypto && !taxSummary ? ' (hors crypto : synthèse fiscale indisponible)' : ''}
            </p>
          </CardContent>
        </Card>
        <Card elevation="raised" className="spot-card border-warning/20 bg-warning/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1">
              <Lightbulb className="h-4 w-4 text-warning" />
              Conseil
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{data.note}</p>
          </CardContent>
        </Card>
      </SpotlightGroup>

      {cryptoRows.length > 0 && (
        <CryptoHarvestCard rows={cryptoRows} fiscalYear={fiscalYear} netPlusValueYtd={netPlusValueYtd} />
      )}

      {titresRows.length > 0 && <TitresHarvestCard rows={titresRows} />}
    </div>
  )
}
