import { useState } from 'react'
import { BarChart3, Calculator, Flame, LineChart } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuthStore } from '@/stores/authStore'
import { formatCurrency as formatCurrencyBase } from '@/lib/utils'
import { DEFAULT_INFLATION, INFLATION_BY_CURRENCY } from '@/features/planning/inflation'
import { usePortfolioValue } from '@/features/planning/queries'
import { useScenarioLibrary } from '@/features/planning/scenarioLibrary'
import { useSimulationRuns } from '@/features/planning/simulationRuns'
import DcaTab from '@/features/planning/simulations/DcaTab'
import DeleteScenarioDialog from '@/features/planning/simulations/DeleteScenarioDialog'
import FireTab from '@/features/planning/simulations/FireTab'
import MonteCarloTab from '@/features/planning/simulations/MonteCarloTab'
import ProjectionTab from '@/features/planning/simulations/ProjectionTab'
import SavedScenarios from '@/features/planning/simulations/SavedScenarios'
import SaveScenarioDialog from '@/features/planning/simulations/SaveScenarioDialog'
import ScenarioComparison from '@/features/planning/simulations/ScenarioComparison'

export default function SimulationsPage() {
  const { user } = useAuthStore()
  const [activeTab, setActiveTab] = useState('fire')
  const livePortfolioValue = usePortfolioValue()
  const userCurrency = user?.preferredCurrency || 'EUR'
  const formatCurrency = (value: number) => formatCurrencyBase(value, userCurrency)
  const suggestedInflation = INFLATION_BY_CURRENCY[userCurrency]?.rate ?? DEFAULT_INFLATION

  const { fire, projection, monteCarlo, dca, snapshot } = useSimulationRuns(livePortfolioValue, suggestedInflation)
  const { list, comparison, saveDialog, deleteDialog } = useScenarioLibrary(snapshot)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-serif font-medium">Simulations</h2>
        <p className="text-muted-foreground">
          Calculateur FIRE probabiliste, projections Monte Carlo et simulations DCA.
          {livePortfolioValue > 0 && (
            <span className="ml-2 text-foreground font-medium">
              Portefeuille actuel : {formatCurrency(livePortfolioValue)}
            </span>
          )}
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="fire" className="flex items-center gap-2">
            <Flame className="h-4 w-4" />
            FIRE
          </TabsTrigger>
          <TabsTrigger value="projection" className="flex items-center gap-2">
            <LineChart className="h-4 w-4" />
            Projection
          </TabsTrigger>
          <TabsTrigger value="montecarlo" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Monte Carlo
          </TabsTrigger>
          <TabsTrigger value="dca" className="flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            DCA
          </TabsTrigger>
        </TabsList>

        <FireTab
          {...fire}
          livePortfolioValue={livePortfolioValue}
          formatCurrency={formatCurrency}
          userCurrency={userCurrency}
          onSave={() => saveDialog.open('fire')}
        />
        <ProjectionTab
          {...projection}
          formatCurrency={formatCurrency}
          userCurrency={userCurrency}
          onSave={() => saveDialog.open('projection')}
        />
        <MonteCarloTab
          {...monteCarlo}
          formatCurrency={formatCurrency}
          userCurrency={userCurrency}
          onSave={() => saveDialog.open('montecarlo')}
        />
        <DcaTab {...dca} formatCurrency={formatCurrency} onSave={() => saveDialog.open('dca')} />
      </Tabs>

      <SavedScenarios {...list} />
      {comparison && <ScenarioComparison comparison={comparison} formatCurrency={formatCurrency} />}
      <SaveScenarioDialog {...saveDialog} />
      <DeleteScenarioDialog {...deleteDialog} />
    </div>
  )
}
