import { useEffect, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageSkeleton } from '@/components/ui/page-skeleton'
import QueryErrorState from '@/components/ui/query-error-state'
import AlertFormDialog from '@/features/alerts/components/AlertFormDialog'
import AlertsCard from '@/features/alerts/components/AlertsCard'
import AlertsSummary from '@/features/alerts/components/AlertsSummary'
import ConditionTypesCard from '@/features/alerts/components/ConditionTypesCard'
import DeleteAlertDialog from '@/features/alerts/components/DeleteAlertDialog'
import TelegramCard from '@/features/alerts/components/TelegramCard'
import { useCheckAlerts, useDeleteAlert, useUpdateAlert } from '@/features/alerts/mutations'
import { useAlertConditions, useAlerts, useAlertSummary } from '@/features/alerts/queries'
import type { Alert } from '@/features/alerts/types'
import { useAssetList } from '@/features/portfolio/hooks'
import { useAuthStore } from '@/stores/authStore'

export default function AlertsPage() {
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Alert | null>(null)

  useEffect(() => {
    fetchCurrentUser()
  }, [fetchCurrentUser])

  const alerts = useAlerts()
  const { data: conditions, isError: conditionsMissing } = useAlertConditions()
  const { data: summary, isError: summaryMissing } = useAlertSummary()
  const { data: assets } = useAssetList()
  const update = useUpdateAlert()
  const remove = useDeleteAlert()
  const check = useCheckAlerts()

  if (alerts.isLoading) {
    return <PageSkeleton titre="Alertes" description="Configurez des alertes sur vos actifs" niveauTitre={2} forme="liste" action />
  }

  if (alerts.error) {
    return <QueryErrorState error={alerts.error} onRetry={alerts.refetch} title="Impossible de charger les alertes" />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-serif font-medium">Alertes</h2>
          <p className="text-muted-foreground">
            Configurez des alertes sur vos actifs
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => check.mutate()} disabled={check.isPending}>
            {check.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Vérifier
          </Button>
          <AlertFormDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} conditions={conditions} assets={assets} disabled={conditionsMissing} />
        </div>
      </div>

      {summary && <AlertsSummary summary={summary} />}
      {summaryMissing && <p className="text-sm text-muted-foreground">Résumé indisponible.</p>}

      <AlertsCard
        alerts={alerts.data}
        conditions={conditions}
        onToggle={(alert) => update.mutate({ id: alert.id, body: { is_active: !alert.is_active } })}
        onDelete={setDeleteTarget}
        onCreate={() => setIsCreateOpen(true)}
      />

      <TelegramCard />

      <ConditionTypesCard conditions={conditions} unavailable={conditionsMissing} />
      <DeleteAlertDialog target={deleteTarget} onConfirm={(alert) => remove.mutate(alert.id)} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}
