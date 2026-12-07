import { Suspense, useState } from 'react'
import { motion } from 'motion/react'
import { useOnboarding } from '@/components/OnboardingWizard'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/empty-state'
import { SkeletonStatCard } from '@/components/ui/skeleton'
import AttentionCard from '@/features/home/components/AttentionCard'
import ChartsRow from '@/features/home/components/ChartsRow'
import HomeHeader from '@/features/home/components/HomeHeader'
import KpiRow from '@/features/home/components/KpiRow'
import NetWorthHero from '@/features/home/components/NetWorthHero'
import ShortcutsCard from '@/features/home/components/ShortcutsCard'
import { STATUS } from '@/features/home/labels'
import { staggerContainer } from '@/features/home/motion'
import { useHomeAudits, useHomeCrowdfunding, useHomeMetrics } from '@/features/home/queries'
import type { HomeMetrics } from '@/features/home/types'
import { useHomeFigures } from '@/features/home/wealth'
import { useInvestorProfile } from '@/features/identity/hooks'
import { usePageVisibility } from '@/hooks/usePageVisibility'
import { lazyWithRetry } from '@/lib/lazyWithRetry'
import { useAuthStore } from '@/stores/authStore'

const OnboardingWizard = lazyWithRetry(() => import('@/components/OnboardingWizard'))

function HomeSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 w-48 bg-card rounded-xl" />
      <div className="h-48 bg-card rounded-2xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <SkeletonStatCard key={i} />
        ))}
      </div>
    </div>
  )
}

export default function MasterDashboardPage() {
  const [selectedPeriod, setSelectedPeriod] = useState(30)
  const pageVisible = usePageVisibility()
  const currency = useAuthStore((s) => s.user?.preferredCurrency || 'EUR')
  const userId = useAuthStore((s) => s.user?.id)
  const { showOnboarding, markDone } = useOnboarding(userId)
  const [onboardingVisible, setOnboardingVisible] = useState(showOnboarding)

  const { data: fresh, isPlaceholderData, isLoading: metricsLoading, isError: metricsError, refetch: refetchMetrics } = useHomeMetrics(selectedPeriod, currency, pageVisible)
  const { data: crowdfunding, isLoading: cfLoading, isError: cfError } = useHomeCrowdfunding()
  const { data: audits, isError: auditsError } = useHomeAudits()
  const { data: profile } = useInvestorProfile(5 * 60_000)
  const [kept, setKept] = useState<{ metrics: HomeMetrics; period: number } | null>(null)
  if (fresh && !isPlaceholderData && kept?.metrics !== fresh) setKept({ metrics: fresh, period: selectedPeriod })
  const metrics = fresh ?? kept?.metrics
  const shownPeriod = fresh && !isPlaceholderData ? selectedPeriod : kept?.period ?? selectedPeriod
  const figures = useHomeFigures(metrics, cfError ? undefined : crowdfunding, audits, shownPeriod, currency)
  const hasHoldings = figures.hasHoldings || cfLoading || cfError

  if ((metricsLoading || cfLoading) && !metrics) return <HomeSkeleton />

  if (metricsError && !metrics) {
    return (
      <EmptyState
        variant="error"
        className="mx-auto mt-10 max-w-lg"
        title="Impossible de charger ton patrimoine"
        description="Une erreur réseau est survenue. Tes données sont en sécurité : réessaie dans un instant."
        action={<Button onClick={() => refetchMetrics()}>Réessayer</Button>}
      />
    )
  }

  return (
    <motion.div className="space-y-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      {onboardingVisible && !hasHoldings && (
        <Suspense fallback={null}>
          <OnboardingWizard onComplete={() => { markDone(); setOnboardingVisible(false) }} />
        </Suspense>
      )}
      <HomeHeader period={selectedPeriod} onPeriod={setSelectedPeriod} />
      {metricsError && <p role="status" className="text-sm text-muted-foreground">{STATUS.stale}</p>}
      {cfError && <p role="status" className="text-sm text-muted-foreground">{STATUS.crowdfunding}</p>}
      {auditsError && <p role="status" className="text-sm text-muted-foreground">{STATUS.audits}</p>}
      <NetWorthHero
        netWorth={figures.netWorth}
        change={figures.change}
        narrative={figures.narrative}
        period={shownPeriod}
        cfValue={figures.cfValue}
        hasHoldings={hasHoldings}
      />
      <KpiRow
        totalInvested={figures.totalInvested}
        pnl={figures.pnl}
        cryptoCagr={figures.cryptoCagr}
        cfValue={figures.cfValue}
        cfContractualRate={figures.cfContractualRate}
        liquidity={metrics?.available_liquidity ?? 0}
      />
      <ChartsRow allocation={figures.allocation} history={metrics?.historical_data} period={shownPeriod} />
      <motion.div className="grid gap-6 lg:grid-cols-2" variants={staggerContainer} initial="hidden" animate="visible">
        <AttentionCard items={figures.attentionItems} />
        <ShortcutsCard dca={profile?.monthly_dca_eur ?? null} />
      </motion.div>
    </motion.div>
  )
}
