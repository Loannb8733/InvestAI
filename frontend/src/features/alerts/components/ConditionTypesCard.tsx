import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { ConditionInfo } from '../types'
import ConditionIcon from './ConditionIcon'

export default function ConditionTypesCard({ conditions }: { conditions: ConditionInfo[] | undefined }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Types d'alertes disponibles</CardTitle>
        <CardDescription>
          Choisissez parmi différentes conditions de déclenchement
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {conditions?.map((condition) => (
            <div key={condition.value} className="p-4 rounded-lg border bg-muted/50">
              <div className="flex items-center gap-2 mb-2">
                <ConditionIcon condition={condition.value} />
                <span className="font-medium">{condition.label}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {condition.description}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
