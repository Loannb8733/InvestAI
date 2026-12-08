import { Receipt } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import type { ReportCard, YearsState } from '../types'
import ReportCardView from './ReportCardView'
import TaxSummaryPanel from './TaxSummaryPanel'

interface Props {
  cryptoCard: ReportCard
  stocksCard: ReportCard
  years: YearsState
  loadingReport: string | null
}

export default function FiscalTab({ cryptoCard, stocksCard, years, loadingReport }: Props) {
  return (
    <>
      <TaxSummaryPanel years={years.list} />

      <div className="grid gap-6 md:grid-cols-2">
        <ReportCardView report={cryptoCard} years={years} loadingReport={loadingReport} />
        <ReportCardView report={stocksCard} years={years} loadingReport={loadingReport} />
      </div>

      <Card elevation="raised" className="bg-muted/50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <Receipt className="h-8 w-8 text-muted-foreground" />
            <div>
              <h3 className="font-semibold mb-2">Régimes fiscaux</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• <strong>Actifs numériques (2086)</strong> : plus-values sur crypto-actifs, exonérées si le total de tes cessions de l'année ne dépasse pas 305 €</li>
                <li>• <strong>Valeurs mobilières</strong> : actions, ETF, obligations — prélèvement forfaitaire unique ou, sur option, barème progressif</li>
                <li>• Les déclarations sont fournies à titre indicatif — consulte un professionnel</li>
                <li>• Les dividendes seront inclus dans le rapport valeurs mobilières</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
