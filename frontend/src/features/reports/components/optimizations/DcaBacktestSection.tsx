import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import SharedEmptyState from '@/components/ui/empty-state'
import { currencySymbol } from '@/lib/utils'
import { validationMessage } from '@/shared/api/errors'
import { RETRY_LATER } from '@/shared/api/notify'
import { useDcaBacktest } from '../../queries'
import type { DcaPoint } from '../../types'
import DcaChart from './DcaChart'
import DcaForm, { type DcaFields } from './DcaForm'
import DcaResults from './DcaResults'
import { INSIGHTS_CURRENCY, monthName } from './format'

const HISTORY_YEARS = 5
const MAX_AMOUNT = 100000
const SYMBOL = /^[A-Z0-9.-]{1,20}$/

function coveredYears(now: Date) {
  const year = now.getFullYear()
  return { first: year - HISTORY_YEARS, firstFull: year - HISTORY_YEARS + 1, last: now.getMonth() === 0 ? year - 1 : year }
}

function problemOf(fields: DcaFields, years: { first: number; last: number }) {
  const amount = Number(fields.amount)
  const year = Number(fields.startYear)
  const symbol = currencySymbol(INSIGHTS_CURRENCY)
  if (!SYMBOL.test(fields.symbol)) return 'Indique un symbole : lettres, chiffres, point ou tiret.'
  if (fields.amount.trim() === '' || !Number.isFinite(amount) || amount < 1) return `Indique un montant mensuel d’au moins 1 ${symbol}.`
  if (amount > MAX_AMOUNT) return `Indique un montant mensuel d’au plus 100 000 ${symbol}.`
  if (!Number.isInteger(year) || year < years.first || year > years.last) {
    return `Choisis une année entre ${years.first} et ${years.last} : l’historique couvre les ${HISTORY_YEARS} dernières années.`
  }
  return null
}

export default function DcaBacktestSection() {
  const years = coveredYears(new Date())
  const [fields, setFields] = useState<DcaFields>({ symbol: 'BTC', assetType: 'crypto', amount: '100', startYear: String(years.firstFull) })
  const [started, setStarted] = useState(false)
  const problem = problemOf(fields, years)
  const startYear = Number(fields.startYear)

  const { data, isError, error, isFetching, refetch } = useDcaBacktest(
    fields.symbol,
    fields.assetType,
    Number(fields.amount),
    startYear,
    started && problem === null,
  )

  const change = (patch: Partial<DcaFields>) => {
    setFields((current) => ({ ...current, ...patch }))
    setStarted(false)
  }

  const handleRun = () => {
    if (problem) return
    if (started) refetch()
    else setStarted(true)
  }

  const chartData: DcaPoint[] = data?.monthly_history ?? []
  const lateStart = data?.start_date && data.start_date !== `${startYear}-01` ? data.start_date : null

  return (
    <div className="space-y-4">
      <DcaForm fields={fields} onChange={change} years={years} problem={problem} running={isFetching} onRun={handleRun} />

      {data && !data.error && !isError && (
        <>
          {lateStart && (
            <p className="text-sm text-muted-foreground">
              {`Calculé depuis ${monthName(lateStart)} : l’historique disponible commence à cette date.`}
            </p>
          )}
          <DcaResults data={data} />
          {chartData.length > 0 && <DcaChart chartData={chartData} />}
        </>
      )}

      {data?.error && !isError && (
        <SharedEmptyState variant="error" icon={AlertTriangle} title={data.error} />
      )}

      {isError && (
        <SharedEmptyState variant="error" icon={AlertTriangle} title="Backtest impossible" description={validationMessage(error) ?? RETRY_LATER} />
      )}
    </div>
  )
}
