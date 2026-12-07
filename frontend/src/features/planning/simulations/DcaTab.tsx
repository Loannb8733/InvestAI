import { TabsContent } from '@/components/ui/tabs'
import type { DCAResult, DcaParams, Runner } from '../types'
import DcaChart from './DcaChart'
import DcaForm from './DcaForm'
import DcaResults from './DcaResults'

interface Props {
  params: DcaParams
  setParams: (p: DcaParams) => void
  result: DCAResult | null
  mutation: Runner<DcaParams>
  formatCurrency: (v: number) => string
  onSave: () => void
}

export default function DcaTab({ result, formatCurrency, ...form }: Props) {
  return (
    <TabsContent value="dca" className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <DcaForm {...form} canSave={!!result} />
        {result && <DcaResults result={result} formatCurrency={formatCurrency} />}
      </div>
      {result?.projections && result.projections.length > 0 && <DcaChart result={result} formatCurrency={formatCurrency} />}
    </TabsContent>
  )
}
