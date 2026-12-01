import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, ShieldAlert, TrendingDown, TrendingUp, Zap } from 'lucide-react'
import type { UnifiedAlert } from '../types'

function AlertIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'shield': return <ShieldAlert className="h-5 w-5" />
    case 'trending_up': return <TrendingUp className="h-5 w-5" />
    case 'trending_down': return <TrendingDown className="h-5 w-5" />
    case 'zap': return <Zap className="h-5 w-5" />
    default: return <AlertTriangle className="h-5 w-5" />
  }
}

const ALERT_TYPE_LABELS: Record<string, string> = {
  support_break: 'cassure support',
  breakout: 'cassure résistance',
  strong_trend: 'tendance forte',
  opportunity: 'opportunité',
  info: 'information',
  buy: 'achat',
  sell: 'vente',
}

const SEVERITY_BOX = { high: 'bg-loss/10 border-loss/20', medium: 'bg-warning/10 border-warning/20', low: 'bg-gain/10 border-gain/20' }
const SEVERITY_TEXT = { high: 'text-loss', medium: 'text-warning', low: 'text-gain' }

export default function UnifiedAlertsCard({ alerts }: { alerts: UnifiedAlert[] }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-warning" />
          Signaux de marché
        </CardTitle>
        <CardDescription>Alertes prédictives et signaux de sentiment combinés</CardDescription>
      </CardHeader>
      <CardContent>
        {alerts.length > 0 ? (
          <div className="space-y-3">
            {alerts.map((alert, i) => (
              <div key={i} className={`p-4 rounded-lg border flex items-start gap-3 ${SEVERITY_BOX[alert.severity]}`}>
                <div className={SEVERITY_TEXT[alert.severity]}>
                  <AlertIcon icon={alert.icon} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">{alert.message}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {alert.symbol && <Badge variant="outline" className="text-xs">{alert.symbol}</Badge>}
                    <span className="text-xs text-muted-foreground capitalize">
                      {ALERT_TYPE_LABELS[alert.type] || alert.type.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-muted-foreground">·</span>
                    <span className="text-xs text-muted-foreground">
                      {alert.source === 'signal' ? 'Signal marché' : 'Prédiction'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">Aucun signal détecté</p>
        )}
      </CardContent>
    </Card>
  )
}
