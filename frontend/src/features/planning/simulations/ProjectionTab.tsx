import { TabsContent } from '@/components/ui/tabs'
import type { ProjectionParams, ProjectionResult, Runner } from '../types'
import ProjectionChart from './ProjectionChart'
import ProjectionForm from './ProjectionForm'
import ProjectionResults from './ProjectionResults'

interface Props {
  params: ProjectionParams
  setParams: (p: ProjectionParams) => void
  result: ProjectionResult | null
  mutation: Runner<ProjectionParams>
  formatCurrency: (v: number) => string
  userCurrency: string
  onSave: () => void
}

export default function ProjectionTab({ result, formatCurrency, ...form }: Props) {
  return (
    <TabsContent value="projection" className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <ProjectionForm {...form} canSave={!!result} />
        {result && <ProjectionResults result={result} formatCurrency={formatCurrency} />}
      </div>
      {result && <ProjectionChart result={result} formatCurrency={formatCurrency} />}
    </TabsContent>
  )
}
