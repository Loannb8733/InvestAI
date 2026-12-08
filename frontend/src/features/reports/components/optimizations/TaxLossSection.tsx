import { AlertTriangle, Lightbulb, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import SharedEmptyState from '@/components/ui/empty-state'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { SERVER_FLAT_RATE, harvestRows } from '../../harvest'
import { useTaxLossHarvesting, useTaxSummary } from '../../queries'
import { CryptoHarvestCard, TitresHarvestCard } from './HarvestCards'
import { money, ratePercent } from './format'
import { Loader, SectionError } from './shared'

const TITLE = 'Réaliser des moins-values pour réduire ton impôt'

const CAPPED = 'Économie plafonnée selon le régime fiscal français.'

function rateText(rate: number | null, year: number) {
  if (rate === null) return `estimation au taux de ${ratePercent(SERVER_FLAT_RATE)}, taux ${year} indisponible`
  return `prélèvement forfaitaire unique de ${ratePercent(rate)} en ${year}`
}

function savingBasis(rate: number | null, year: number, cryptoExcluded: boolean) {
  if (rate !== null) return `Prélèvement forfaitaire unique de ${ratePercent(rate)} en ${year}. ${CAPPED}`
  const fallback = `Estimation au taux de ${ratePercent(SERVER_FLAT_RATE)} (taux ${year} indisponible). ${CAPPED}`
  return cryptoExcluded ? `${fallback} Crypto exclue : synthèse fiscale indisponible.` : fallback
}

export default function TaxLossSection() {
  const { data, isLoading, isError, isFetching, refetch } = useTaxLossHarvesting()
  const fiscalYear = new Date().getFullYear()
  const { data: taxSummary, isLoading: summaryLoading } = useTaxSummary(fiscalYear)

  if (isLoading || summaryLoading) return <Loader />

  if (isError && !data) {
    return <SectionError title="Impossible de charger tes moins-values" retrying={isFetching} onRetry={() => refetch()} />
  }

  if (!data || data.nb_candidates === 0) {
    return (
      <SharedEmptyState
        icon={TrendingUp}
        title="Aucune opportunité"
        description="Aucune de tes positions n’est en moins-value : rien à réaliser pour réduire ton impôt."
      />
    )
  }

  const { hasCrypto, netPlusValueYtd, rate, cryptoRows, titresRows, totalSaving } = harvestRows(data.opportunities, taxSummary)
  const rateLabel = rateText(rate, fiscalYear)

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">{TITLE}</h2>
      <div className="flex items-start gap-2 rounded-md bg-warning/10 border border-warning/20 px-3 py-2">
        <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
        <p className="text-[11px] text-warning dark:text-warning leading-tight">
          Vendre une position en perte pour réduire l’impôt obéit à des règles précises (rachat immédiat,
          abus de droit). Ces informations sont indicatives et ne constituent pas un conseil fiscal :
          consulte un conseiller fiscal agréé avant toute décision.
        </p>
      </div>
      <SpotlightGroup className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Moins-values totales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-medium text-loss">{money(data.total_harvestable)}</div>
            <p className="text-xs text-muted-foreground">{data.nb_candidates} positions</p>
          </CardContent>
        </Card>
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Économie d’impôt estimée</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-medium text-gain">{money(totalSaving)}</div>
            <p className="text-xs text-muted-foreground">{savingBasis(rate, fiscalYear, hasCrypto && !taxSummary)}</p>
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

      {titresRows.length > 0 && <TitresHarvestCard rows={titresRows} rateText={rateLabel} />}
    </div>
  )
}
