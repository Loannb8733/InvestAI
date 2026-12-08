import { ResponsiveRadar } from '@nivo/radar'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ProjectAudit } from '../auditTypes'

export default function AuditScores({ audit }: { audit: ProjectAudit }) {
  const { theme, color } = useNivoTheme()
  const scores = [
    { subject: 'Opérateur', score: audit.score_operator },
    { subject: 'Localisation', score: audit.score_location },
    { subject: 'Garanties', score: audit.score_guarantees },
    { subject: 'Rendement/risque', score: audit.score_risk_return },
    { subject: 'Administratif', score: audit.score_admin },
  ]
  const noted = scores.filter((s): s is { subject: string; score: number } => s.score != null)

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Score de robustesse
          {audit.risk_score != null && (
            <Badge variant="outline" className="text-lg">
              {audit.risk_score}/10
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {noted.length >= 3 && (
          <div className="h-[280px]" aria-hidden="true">
            <ResponsiveRadar
              data={noted}
              keys={['score']}
              indexBy="subject"
              theme={theme}
              maxValue={10}
              margin={{ top: 28, right: 36, bottom: 28, left: 36 }}
              gridLevels={5}
              gridShape="circular"
              gridLabelOffset={12}
              colors={[color('--chart-2')]}
              fillOpacity={0.3}
              borderWidth={2}
              borderColor={{ from: 'color' }}
            />
          </div>
        )}
        <ul className="grid grid-cols-2 gap-1 text-sm">
          {scores.map((s) => (
            <li key={s.subject}>
              {s.subject} : {s.score == null ? 'non noté' : `${s.score}/10`}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
