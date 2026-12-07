import { Fragment } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatFieldValue, SCENARIO_FIELDS, SCENARIO_KIND_META } from '../scenarios'
import type { SavedScenario, ScenarioKind } from '../types'

interface Props {
  comparison: { a: SavedScenario; b: SavedScenario; kind: ScenarioKind }
  formatCurrency: (v: number) => string
}

export default function ScenarioComparison({ comparison, formatCurrency }: Props) {
  const meta = SCENARIO_KIND_META[comparison.kind]
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowLeftRight className="h-5 w-5 text-accent" />
          Comparaison de scénarios
          <Badge variant={meta.badge}>{meta.label}</Badge>
        </CardTitle>
        <CardDescription>
          Paramètres et résultats clés côte à côte — les valeurs qui diffèrent sont surlignées.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-64" />
              <TableHead>{comparison.a.name}</TableHead>
              <TableHead>{comparison.b.name}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(['params', 'results'] as const).map((section) => (
              <Fragment key={section}>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableCell colSpan={3} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {section === 'params' ? 'Paramètres' : 'Résultats'}
                  </TableCell>
                </TableRow>
                {SCENARIO_FIELDS[comparison.kind][section].map((field) => {
                  const source = section === 'params' ? 'inputs' : 'results'
                  const va = comparison.a.parameters?.[source]?.[field.key]
                  const vb = comparison.b.parameters?.[source]?.[field.key]
                  if (va === undefined && vb === undefined) return null
                  const differs = JSON.stringify(va ?? null) !== JSON.stringify(vb ?? null)
                  const cellClass = differs ? 'bg-warning/10 font-medium' : ''
                  return (
                    <TableRow key={field.key}>
                      <TableCell className="text-muted-foreground">{field.label}</TableCell>
                      <TableCell className={`font-mono tabular-nums ${cellClass}`}>
                        {formatFieldValue(va, field.format, formatCurrency)}
                      </TableCell>
                      <TableCell className={`font-mono tabular-nums ${cellClass}`}>
                        {formatFieldValue(vb, field.format, formatCurrency)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
