import { TabsContent } from '@/components/ui/tabs'
import type { MonteCarloData, MonteCarloParams, Runner } from '../types'
import MonteCarloChart from './MonteCarloChart'
import MonteCarloForm from './MonteCarloForm'
import MonteCarloResults from './MonteCarloResults'

interface Props {
  params: MonteCarloParams
  setParams: (p: MonteCarloParams) => void
  result: MonteCarloData | null
  applied: MonteCarloParams | null
  mutation: Runner<MonteCarloParams>
  formatCurrency: (v: number) => string
  userCurrency: string
  onSave: () => void
}

export default function MonteCarloTab({ result, applied, formatCurrency, ...form }: Props) {
  return (
    <TabsContent value="montecarlo" className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <MonteCarloForm {...form} canSave={!!result} />
        {result && <MonteCarloResults result={result} applied={applied} formatCurrency={formatCurrency} />}
      </div>
      {result && <MonteCarloChart result={result} />}
    </TabsContent>
  )
}
