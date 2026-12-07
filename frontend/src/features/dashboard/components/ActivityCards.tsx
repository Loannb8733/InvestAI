import { useNavigate } from 'react-router'
import { Bell, Calendar, ChevronRight, Clock } from 'lucide-react'
import { AssetIconCompact } from '@/components/ui/asset-icon'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatQuantity } from '@/lib/utils'
import { EVENT_LABELS, MASK, TRANSACTION_LABELS, isOutflow, type Money } from '../labels'
import type { ActiveAlert, RecentTransaction, UpcomingEvent } from '../types'

function amount(tx: RecentTransaction, money: Money) {
  if (tx.total === 0 && tx.quantity > 0) {
    const quantity = money(1) === MASK ? MASK : `${formatQuantity(tx.quantity)} ${tx.symbol}`
    return tx.transaction_type === 'staking' ? quantity : `+${quantity}`
  }
  return `${isOutflow(tx.transaction_type) ? '-' : '+'}${money(tx.total)}`
}

export function RecentTransactionsCard({ transactions, periodLabel, money }: { transactions: RecentTransaction[]; periodLabel: string; money: Money }) {
  const navigate = useNavigate()
  return (
    <Card elevation="raised">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4" />Transactions récentes <span className="text-xs font-normal text-muted-foreground">({periodLabel})</span></CardTitle>
        <Button variant="ghost" size="sm" onClick={() => navigate('/transactions')}>Voir tout<ChevronRight className="h-4 w-4 ml-1" /></Button>
      </CardHeader>
      <CardContent>
        {transactions.length > 0 ? (
          <div className="space-y-3">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AssetIconCompact symbol={tx.symbol} assetType={tx.asset_type} size={28} />
                  <div>
                    <p className="text-sm font-medium">{tx.symbol}</p>
                    <p className="text-xs text-muted-foreground">{TRANSACTION_LABELS[tx.transaction_type] || tx.transaction_type}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-medium ${isOutflow(tx.transaction_type) ? 'text-loss' : 'text-gain'}`}>
                    {amount(tx, money)}
                  </p>
                  <p className="text-xs text-muted-foreground">{new Date(tx.executed_at).toLocaleDateString('fr-FR')}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (<p className="text-muted-foreground text-center py-8">Aucune transaction</p>)}
      </CardContent>
    </Card>
  )
}

function AlertRows({ alerts }: { alerts: ActiveAlert[] }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-2">ALERTES ACTIVES</p>
      <div className="space-y-2">
        {alerts.slice(0, 3).map((alert) => (
          <div key={alert.id} className="flex items-center justify-between p-2 bg-muted/50 rounded">
            <div className="flex items-center gap-2"><Bell className="h-3 w-3 text-warning" /><span className="text-sm">{alert.name}</span></div>
            {alert.symbol && <span className="text-xs text-muted-foreground">{alert.symbol}</span>}
          </div>
        ))}
      </div>
    </div>
  )
}

function EventRows({ events, money }: { events: UpcomingEvent[]; money: Money }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-2">ÉVÉNEMENTS À VENIR</p>
      <div className="space-y-2">
        {events.slice(0, 3).map((event) => (
          <div key={event.id} className="flex items-center justify-between p-2 bg-muted/50 rounded">
            <div className="flex items-center gap-2">
              <Calendar className="h-3 w-3 text-accent" />
              <div><span className="text-sm">{event.title}</span><p className="text-xs text-muted-foreground">{EVENT_LABELS[event.event_type] || event.event_type}</p></div>
            </div>
            <div className="text-right">
              {event.amount && (<p className="text-sm font-medium text-gain">+{money(event.amount)}</p>)}
              <p className="text-xs text-muted-foreground">{new Date(event.event_date).toLocaleDateString('fr-FR')}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AlertsEventsCard({ alerts, events, money }: { alerts: ActiveAlert[]; events: UpcomingEvent[]; money: Money }) {
  const navigate = useNavigate()
  return (
    <Card elevation="raised" className="lg:col-span-1">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4" />Alertes & Événements</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {alerts.length > 0 && <AlertRows alerts={alerts} />}
          {events.length > 0 && <EventRows events={events} money={money} />}
          {alerts.length === 0 && events.length === 0 && (
            <div className="text-center py-4">
              <p className="text-muted-foreground text-sm">Aucune alerte ou événement</p>
              <div className="flex gap-2 justify-center mt-3">
                <Button variant="outline" size="sm" onClick={() => navigate('/alerts')}><Bell className="h-3 w-3 mr-1" />Alertes</Button>
                <Button variant="outline" size="sm" onClick={() => navigate('/calendar')}><Calendar className="h-3 w-3 mr-1" />Calendrier</Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
