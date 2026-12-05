import { Bell, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import EmptyState from '@/components/ui/empty-state'
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { conditionLabel } from '../conditions'
import type { Alert, ConditionInfo } from '../types'
import AlertRow from './AlertRow'

interface AlertsCardProps {
  alerts: Alert[] | undefined
  conditions: ConditionInfo[] | undefined
  onToggle: (alert: Alert) => void
  onDelete: (alert: Alert) => void
  onCreate: () => void
}

function AlertsTable({ alerts, conditions, onToggle, onDelete }: Omit<AlertsCardProps, 'alerts' | 'onCreate'> & { alerts: Alert[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nom</TableHead>
          <TableHead>Actif</TableHead>
          <TableHead>Condition</TableHead>
          <TableHead>Seuil</TableHead>
          <TableHead>Déclenchements</TableHead>
          <TableHead>Statut</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {alerts.map((alert) => (
          <AlertRow
            key={alert.id}
            alert={alert}
            conditionLabel={conditionLabel(conditions, alert.condition)}
            onToggle={onToggle}
            onDelete={onDelete}
          />
        ))}
      </TableBody>
    </Table>
  )
}

export default function AlertsCard({ alerts, onCreate, ...props }: AlertsCardProps) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Mes alertes</CardTitle>
        <CardDescription>
          Gérez vos alertes de prix et de performance
        </CardDescription>
      </CardHeader>
      <CardContent>
        {alerts && alerts.length > 0 ? (
          <AlertsTable alerts={alerts} {...props} />
        ) : (
          <EmptyState
            icon={Bell}
            title="Restez informé sans surveiller"
            description="Créez une première alerte et laissez InvestAI vous prévenir dès qu'un actif franchit le seuil qui compte pour vous."
            action={
              <Button onClick={onCreate}>
                <Plus className="h-4 w-4 mr-2" />
                Créer une alerte
              </Button>
            }
            className="border-0"
          />
        )}
      </CardContent>
    </Card>
  )
}
