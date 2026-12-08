import { FileDown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import type { ReportCard, YearsState } from '../types'
import ReportCardView from './ReportCardView'

interface Props {
  cards: ReportCard[]
  years: YearsState
  loadingReport: string | null
}

export default function ExportsTab({ cards, years, loadingReport }: Props) {
  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        {cards.map((report) => (
          <ReportCardView key={report.id} report={report} years={years} loadingReport={loadingReport} />
        ))}
      </div>

      <Card elevation="raised" className="bg-muted/50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <FileDown className="h-8 w-8 text-muted-foreground" />
            <div>
              <h3 className="font-semibold mb-2">À propos des rapports</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Les rapports PDF sont optimisés pour l'impression et l'archivage</li>
                <li>• Les fichiers Excel permettent une analyse détaillée et personnalisée</li>
                <li>• Les données sont calculées en temps réel à partir de vos transactions</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
