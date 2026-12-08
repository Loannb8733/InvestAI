import { ArrowRightLeft, FileDown, Lightbulb, Receipt } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useReportExports } from '@/features/reports/useReportExports'
import { useReportsAddress } from '@/features/reports/useReportsAddress'
import ExportsTab from '@/features/reports/components/ExportsTab'
import FiscalTab from '@/features/reports/components/FiscalTab'
import RebalancingTab from '@/features/reports/components/rebalancing/RebalancingTab'
import OptimizationsTab from '@/features/reports/components/optimizations/OptimizationsTab'

export default function ReportsPage() {
  const { tab, openTab } = useReportsAddress()
  const { years, loadingReport, generalCards, cryptoCard, stocksCard } = useReportExports()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-medium">Rapports</h1>
        <p className="text-muted-foreground">
          Génère et télécharge tes rapports de performance et tes déclarations fiscales
        </p>
      </div>

      <Tabs value={tab} onValueChange={openTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="exports" className="gap-2">
            <FileDown className="h-4 w-4" />
            Exports
          </TabsTrigger>
          <TabsTrigger value="fiscal" className="gap-2">
            <Receipt className="h-4 w-4" />
            Fiscalité
          </TabsTrigger>
          <TabsTrigger value="strategy" className="gap-2">
            <ArrowRightLeft className="h-4 w-4" />
            Stratégie
          </TabsTrigger>
          <TabsTrigger value="optimisations" className="gap-2">
            <Lightbulb className="h-4 w-4" />
            Optimisations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="exports" className="space-y-6">
          <ExportsTab cards={generalCards} years={years} loadingReport={loadingReport} />
        </TabsContent>

        <TabsContent value="fiscal" className="space-y-6">
          <FiscalTab cryptoCard={cryptoCard} stocksCard={stocksCard} years={years} loadingReport={loadingReport} />
        </TabsContent>

        <TabsContent value="strategy">
          <RebalancingTab />
        </TabsContent>

        <TabsContent value="optimisations">
          <OptimizationsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
