import type { Dispatch, SetStateAction } from 'react'
import { TabsContent } from '@/components/ui/tabs'
import type { FIREProbResult, FireParams, Runner } from '../types'
import FireAssumptions from './FireAssumptions'
import { FireMedianChart, FireProbabilityChart } from './FireCharts'
import FireForm from './FireForm'
import FireResults from './FireResults'

interface Props {
  params: FireParams
  setParams: Dispatch<SetStateAction<FireParams>>
  result: FIREProbResult | null
  mutation: Runner<FireParams>
  livePortfolioValue: number
  formatCurrency: (v: number) => string
  userCurrency: string
  onSave: () => void
}

export default function FireTab(props: Props) {
  const { result, formatCurrency } = props
  return (
    <TabsContent value="fire" className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <FireForm {...props} />
        {result && <FireResults result={result} formatCurrency={formatCurrency} />}
      </div>
      {result && <FireProbabilityChart result={result} />}
      {result && <FireMedianChart result={result} formatCurrency={formatCurrency} />}
      {result && <FireAssumptions result={result} formatCurrency={formatCurrency} />}
    </TabsContent>
  )
}
