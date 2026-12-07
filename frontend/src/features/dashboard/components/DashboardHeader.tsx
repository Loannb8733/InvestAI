import { useState } from 'react'
import { Eye, EyeOff, Printer, Radio, RefreshCw, Settings2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PERIOD_OPTIONS } from '../labels'
import type { useDashboardLayout } from '../layout'
import type { DashboardMetrics } from '../types'
import CustomizePanel from './CustomizePanel'
import StalePriceBadge from './StalePriceBadge'

interface DashboardHeaderProps {
  metrics: DashboardMetrics
  wsConnected: boolean
  pricesFrozen: boolean
  period: number
  onPeriod: (period: number) => void
  layout: ReturnType<typeof useDashboardLayout>
  privacyMode: boolean
  onPrivacy: () => void
  onExport: () => void
  onRefresh: () => void
}

export default function DashboardHeader({
  metrics,
  wsConnected,
  pricesFrozen,
  period,
  onPeriod,
  layout,
  privacyMode,
  onPrivacy,
  onExport,
  onRefresh,
}: DashboardHeaderProps) {
  const [showCustomize, setShowCustomize] = useState(false)
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-serif font-medium">Poche crypto</h1>
        <div className="flex items-center gap-3 mt-1">
          <p className="text-sm text-muted-foreground">
            Dernière mise à jour : {new Date(metrics.last_updated).toLocaleString('fr-FR')}
          </p>
          {wsConnected && (
            <Badge variant="outline" className="text-gain border-gain/50 bg-gain/10 gap-1 text-xs">
              <Radio className="h-3 w-3 animate-pulse" />
              Live
            </Badge>
          )}
          <StalePriceBadge wsConnected={!pricesFrozen} forexStale={metrics.forex_stale} unpricedSymbols={metrics.unpriced_symbols} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex bg-muted rounded-lg p-1">
          {PERIOD_OPTIONS.map((option) => (
            <Button
              key={option.value}
              variant={period === option.value ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onPeriod(option.value)}
              className="px-3"
            >
              {option.label}
            </Button>
          ))}
        </div>
        <div className="flex gap-2 relative">
          <Button variant="outline" size="sm" onClick={() => setShowCustomize((v) => !v)}>
            <Settings2 className="h-4 w-4 mr-2" />
            Personnaliser
          </Button>
          {showCustomize && (
            <CustomizePanel
              visibleWidgets={layout.visibleWidgets}
              hiddenWidgets={layout.hiddenWidgets}
              onToggle={layout.toggleWidget}
              onReset={layout.resetLayout}
              onClose={() => setShowCustomize(false)}
            />
          )}
          <Button variant="outline" size="sm" onClick={onPrivacy} title={privacyMode ? 'Afficher les montants' : 'Masquer les montants'}>
            {privacyMode ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
            {privacyMode ? 'Afficher' : 'Masquer'}
          </Button>
          <Button variant="outline" size="sm" onClick={onExport} data-no-print>
            <Printer className="h-4 w-4 mr-2" />
            PDF
          </Button>
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualiser
          </Button>
        </div>
      </div>
    </div>
  )
}
