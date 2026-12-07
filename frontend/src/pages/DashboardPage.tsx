import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRightLeft, Bell, Plus, RefreshCw, ShieldAlert, Wallet } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/empty-state'
import { Skeleton, SkeletonStatCard } from '@/components/ui/skeleton'
import DashboardHeader from '@/features/dashboard/components/DashboardHeader'
import DashboardWidgets from '@/features/dashboard/components/DashboardWidgets'
import { RETRY_LATER, moneyFormatter } from '@/features/dashboard/labels'
import { useDashboardLayout } from '@/features/dashboard/layout'
import { useBenchmarks, useCrowdfundingSummary, useDashboardMetrics } from '@/features/dashboard/queries'
import type { DashboardMetrics } from '@/features/dashboard/types'
import { useExportPdf } from '@/hooks/useExportPdf'
import { usePageVisibility } from '@/hooks/usePageVisibility'
import { useRealtimePrices } from '@/hooks/useRealtimePrices'
import { useAuthStore } from '@/stores/authStore'

const PRIVACY_KEY = 'investai-privacy'

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <SkeletonStatCard key={i} />
        ))}
      </div>
    </div>
  )
}

function QuickActions() {
  const navigate = useNavigate()
  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={() => navigate('/portfolio')}>
        <Plus className="h-4 w-4 mr-1" />
        Ajouter un actif
      </Button>
      <Button variant="outline" size="sm" onClick={() => navigate('/transactions')}>
        <ArrowRightLeft className="h-4 w-4 mr-1" />
        Nouvelle transaction
      </Button>
      <Button variant="outline" size="sm" onClick={() => navigate('/alerts')}>
        <Bell className="h-4 w-4 mr-1" />
        Créer une alerte
      </Button>
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState(0)
  const { exportToPdf } = useExportPdf()
  const pageVisible = usePageVisibility()
  const layout = useDashboardLayout()
  const [showBenchmarks, setShowBenchmarks] = useState(false)
  const [privacyMode, setPrivacyMode] = useState(() => localStorage.getItem(PRIVACY_KEY) === 'true')
  const currency = useAuthStore((s) => s.user?.preferredCurrency || 'EUR')

  const { data: fresh, isLoading, isPlaceholderData, error, refetch } = useDashboardMetrics(period, currency, pageVisible)
  const [kept, setKept] = useState<{ metrics: DashboardMetrics; period: number } | null>(null)
  if (fresh && !isPlaceholderData && kept?.metrics !== fresh) setKept({ metrics: fresh, period })
  const metrics = fresh ?? kept?.metrics
  const shownPeriod = fresh ? period : kept?.period ?? period
  const { data: crowdfunding, isError: crowdfundingFailed } = useCrowdfundingSummary()
  const { data: benchmarks } = useBenchmarks(shownPeriod, currency, showBenchmarks)

  const symbols = useMemo(() => metrics?.asset_allocation.map((a) => a.symbol) ?? [], [metrics?.asset_allocation])
  const { prices: livePrices, connected: wsConnected } = useRealtimePrices(symbols, currency)
  const [streamed, setStreamed] = useState(false)
  if (wsConnected && !streamed) setStreamed(true)

  if (isLoading) return <DashboardSkeleton />

  if (error && !metrics) {
    return (
      <EmptyState
        variant="error"
        title="Impossible de charger le tableau de bord"
        description={RETRY_LATER}
        action={<Button onClick={() => refetch()}>Réessayer</Button>}
      />
    )
  }

  if (!metrics || metrics.assets_count === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-serif font-medium">Poche crypto</h1>
        <EmptyState
          icon={Wallet}
          title="Bienvenue sur InvestAI !"
          description="Commencez par créer un portefeuille et ajouter vos premiers actifs pour voir apparaître vos métriques et analyses."
          action={<Button onClick={() => navigate('/portfolio')}>Créer mon premier portefeuille</Button>}
        />
      </div>
    )
  }

  const { concentration } = metrics.advanced_metrics
  const togglePrivacy = () =>
    setPrivacyMode((v) => {
      localStorage.setItem(PRIVACY_KEY, String(!v))
      return !v
    })

  return (
    <div className="space-y-6">
      <DashboardHeader
        metrics={metrics}
        wsConnected={wsConnected}
        pricesFrozen={streamed && !wsConnected}
        period={period}
        onPeriod={setPeriod}
        layout={layout}
        privacyMode={privacyMode}
        onPrivacy={togglePrivacy}
        onExport={() => exportToPdf('Dashboard InvestAI')}
        onRefresh={() => refetch()}
      />
      {concentration.is_concentrated && (
        <div className="space-y-2">
          <Alert variant="destructive" className="border-loss/50 bg-loss/10">
            <ShieldAlert className="h-4 w-4" />
            <AlertDescription>
              Alerte concentration : {concentration.top_asset} représente {(concentration.top_concentration ?? 0).toLocaleString('fr-FR')} % de votre portefeuille.
              Envisagez de diversifier vos investissements.
            </AlertDescription>
          </Alert>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-3">
          <p role="status" className="text-sm text-muted-foreground">Actualisation impossible pour le moment : les chiffres affichés peuvent dater.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Réessayer
          </Button>
        </div>
      )}
      <QuickActions />
      <DashboardWidgets
        metrics={metrics}
        period={shownPeriod}
        widgets={layout.visibleWidgets}
        onMove={layout.moveWidget}
        crowdfunding={crowdfunding}
        crowdfundingFailed={crowdfundingFailed}
        benchmarks={benchmarks}
        showBenchmarks={showBenchmarks}
        onToggleBenchmarks={() => setShowBenchmarks((v) => !v)}
        livePrices={livePrices}
        privacyMode={privacyMode}
        money={moneyFormatter(privacyMode, currency)}
      />
    </div>
  )
}
