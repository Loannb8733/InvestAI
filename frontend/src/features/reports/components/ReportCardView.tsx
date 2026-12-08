import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ReportCard, YearsState } from '../types'

interface Props {
  report: ReportCard
  years: YearsState
  loadingReport: string | null
}

function YearsUnavailable({ years }: { years: YearsState }) {
  return (
    <p className="text-xs text-muted-foreground mt-2" role="status">
      Seule l'année courante est proposée : la liste des années n'a pas pu être
      chargée.{' '}
      <button
        type="button"
        onClick={() => years.retry()}
        disabled={years.retrying}
        className="underline underline-offset-2 hover:text-foreground disabled:opacity-50"
      >
        {years.retrying ? 'Nouvelle tentative…' : 'Réessayer'}
      </button>
    </p>
  )
}

export default function ReportCardView({ report, years, loadingReport }: Props) {
  return (
    <Card elevation="raised" className="flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-lg ${report.bgColor}`}>
            <report.icon className={`h-6 w-6 ${report.color}`} />
          </div>
          <div>
            <CardTitle className="text-lg">{report.title}</CardTitle>
          </div>
        </div>
        <CardDescription className="mt-2">
          {report.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-end">
        {report.yearSelector && report.yearValue !== undefined && report.onYearChange && (
          <div className="mb-4">
            <p className="text-sm font-medium mb-2">
              Année fiscale
            </p>
            <Select value={report.yearValue} onValueChange={report.onYearChange}>
              <SelectTrigger aria-label={`Année fiscale de la déclaration — ${report.title}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.list.map((year: number) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {years.failed && <YearsUnavailable years={years} />}
          </div>
        )}
        <div className="flex gap-2">
          {report.actions.map((action) => (
            <Button
              key={action.label}
              variant="outline"
              className="flex-1"
              onClick={action.onClick}
              disabled={report.unavailable || loadingReport !== null}
            >
              {loadingReport === `${report.id}-${action.label.toLowerCase()}` ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <action.icon className="h-4 w-4 mr-2" />
              )}
              {action.label}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
