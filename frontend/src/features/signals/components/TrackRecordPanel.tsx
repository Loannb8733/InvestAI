import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { CheckCircle, History, Loader2, XCircle } from 'lucide-react'
import { useTrackRecord } from '../queries'
import type { TrackRecord } from '../types'

function tone(value: number | null | undefined, good: (v: number) => boolean, fair: (v: number) => boolean) {
  if (value == null) return 'text-muted-foreground'
  if (good(value)) return 'text-gain'
  if (fair(value)) return 'text-warning'
  return 'text-loss'
}

const mapeTone = (v: number | null | undefined) => tone(v, (x) => x <= 5, (x) => x <= 10)

function Metric({ title, value, caption, color }: { title: string; value: string; caption: string; color: string }) {
  return (
    <div className="text-center p-2 rounded bg-background">
      <p className="text-[10px] text-muted-foreground">{title}</p>
      <p className={`text-sm font-bold ${color}`}>{value}</p>
      <p className="text-[10px] text-muted-foreground">{caption}</p>
    </div>
  )
}

function RecordsTable({ records }: { records: TrackRecord['records'] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th scope="col" className="text-left py-1.5 px-2 text-[10px] font-medium text-muted-foreground">Date</th>
            <th scope="col" className="text-right py-1.5 px-2 text-[10px] font-medium text-muted-foreground">Prédit</th>
            <th scope="col" className="text-right py-1.5 px-2 text-[10px] font-medium text-muted-foreground">Réel</th>
            <th scope="col" className="text-right py-1.5 px-2 text-[10px] font-medium text-muted-foreground">Erreur</th>
            <th scope="col" className="text-center py-1.5 px-2 text-[10px] font-medium text-muted-foreground">Dir.</th>
          </tr>
        </thead>
        <tbody>
          {records.slice(0, 8).map((r, i) => (
            <tr key={i} className="border-b last:border-0">
              <td className="py-1.5 px-2 text-[10px] text-muted-foreground">
                {r.target_date ? new Date(r.target_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'}
              </td>
              <td className="py-1.5 px-2 text-[10px] text-right tabular-nums">
                {r.predicted_price != null ? formatCurrency(r.predicted_price) : '—'}
              </td>
              <td className="py-1.5 px-2 text-[10px] text-right tabular-nums">
                {r.actual_price != null ? formatCurrency(r.actual_price) : '—'}
              </td>
              <td className={`py-1.5 px-2 text-[10px] text-right tabular-nums ${mapeTone(r.mape)}`}>
                {r.mape != null ? `${r.mape.toFixed(1)}%` : '—'}
              </td>
              <td className="py-1.5 px-2 text-center">
                {r.direction_correct == null ? (
                  <span className="text-[10px] text-muted-foreground">—</span>
                ) : r.direction_correct ? (
                  <CheckCircle className="h-3 w-3 text-gain mx-auto" />
                ) : (
                  <XCircle className="h-3 w-3 text-loss mx-auto" />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function TrackRecordPanel({ symbol }: { symbol: string }) {
  const { data, isLoading } = useTrackRecord(symbol)

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-3">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span className="text-xs text-muted-foreground">Chargement du track record...</span>
      </div>
    )
  }

  if (!data || data.summary.total_checked === 0) {
    return (
      <div className="py-3">
        <p className="text-xs text-muted-foreground">Aucun historique de prédiction vérifié pour {symbol}</p>
      </div>
    )
  }

  const s = data.summary
  const percent = (value: number | null | undefined, digits: number) => (value != null ? `${value.toFixed(digits)}%` : 'N/A')

  return (
    <div className="mt-4 p-4 rounded-lg bg-muted/30 border">
      <div className="flex items-center gap-2 mb-3">
        <History className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">Track Record</span>
        <Badge variant="outline" className="text-[10px] ml-auto">{s.total_checked} prédictions vérifiées</Badge>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-3">
        <Metric title="Erreur moy." value={percent(s.avg_mape, 1)} caption="MAPE" color={mapeTone(s.avg_mape)} />
        <Metric title="Direction" value={percent(s.direction_accuracy, 0)} caption="précision" color={tone(s.direction_accuracy, (x) => x >= 60, (x) => x >= 50)} />
        <Metric title="Couverture IC" value={percent(s.ci_coverage, 0)} caption="dans les bandes" color={tone(s.ci_coverage, (x) => x >= 90, (x) => x >= 70)} />
      </div>
      {data.records.length > 0 && <RecordsTable records={data.records} />}
    </div>
  )
}
