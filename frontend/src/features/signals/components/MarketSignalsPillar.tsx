import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AlertTriangle, BarChart3, Loader2, Repeat, Zap } from 'lucide-react'
import { useSignalsData } from '../useSignalsData'
import AnomaliesSection from './AnomaliesSection'
import CycleContextSection from './CycleContextSection'
import ProjectionsSection from './ProjectionsSection'
import StrategyTable from './StrategyTable'
import TopAlphaCard from './TopAlphaCard'

export default function MarketSignalsPillar() {
  const pd = useSignalsData()

  if (pd.loadingPredictions || pd.loadingSentiment) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-warning/30 bg-warning/5 p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-warning mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-warning dark:text-warning">Analyse exploratoire</p>
          <p className="text-xs text-muted-foreground mt-1">
            Ces projections sont basées sur des modèles statistiques appliqués aux prix historiques.
            Elles ne constituent pas des conseils d'investissement. Les marchés crypto sont hautement
            imprévisibles — aucun modèle ne peut prédire l'avenir de manière fiable.
          </p>
        </div>
      </div>

      <Tabs defaultValue="cycle" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="cycle" className="flex items-center gap-2">
            <Repeat className="h-4 w-4" />
            <span className="hidden sm:inline">Cycle & contexte</span>
            <span className="sm:hidden">Cycle</span>
            {pd.highAlerts > 0 && (
              <span className="ml-1 w-5 h-5 rounded-full bg-loss text-white text-xs flex items-center justify-center">
                {pd.highAlerts}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="projections" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />Projections
          </TabsTrigger>
          <TabsTrigger value="alpha" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">Signaux Alpha</span>
            <span className="sm:hidden">Alpha</span>
          </TabsTrigger>
          <TabsTrigger value="anomalies" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />Anomalies
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cycle">
          <CycleContextSection pd={pd} />
        </TabsContent>

        <TabsContent value="projections">
          <ProjectionsSection pd={pd} />
        </TabsContent>

        <TabsContent value="alpha">
          <div className="space-y-4">
            <TopAlphaCard />
            <StrategyTable />
          </div>
        </TabsContent>

        <TabsContent value="anomalies">
          <AnomaliesSection />
        </TabsContent>
      </Tabs>
    </div>
  )
}
