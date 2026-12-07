import { useState, useCallback, useEffect, useRef } from 'react'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { formatCurrency } from '@/lib/utils'
import { AlertTriangle, Calendar, Loader2, Shield } from 'lucide-react'
import { useGoalProjection } from '../queries'
import { probBadge } from './badges'
import { ProjectionCurve } from './ProjectionCurve'

export function ProjectionChart({ goalId, color }: { goalId: string; color: string }) {
  const [dcaAmount, setDcaAmount] = useState(0)
  const [debouncedDca, setDebouncedDca] = useState(0)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const userTouched = useRef(false)

  const { data, isLoading, isFetching } = useGoalProjection(goalId, debouncedDca)

  useEffect(() => {
    if (!userTouched.current && data && data.rmc_with_returns > 0 && dcaAmount === 0) {
      const suggested = Math.max(1, Math.round(data.rmc_with_returns))
      setDcaAmount(suggested)
      setDebouncedDca(suggested)
    }
  }, [data, dcaAmount])

  const handleSliderChange = useCallback((value: number[]) => {
    userTouched.current = true
    setDcaAmount(value[0])
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => setDebouncedDca(value[0]), 300)
  }, [])

  useEffect(() => {
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current) }
  }, [])

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (!data || data.curve.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">DCA mensuel</Label>
          <span className="text-sm font-semibold">{formatCurrency(dcaAmount)}/mois</span>
        </div>
        <Slider
          value={[dcaAmount]}
          onValueChange={handleSliderChange}
          min={0}
          max={500}
          step={5}
          className="w-full"
        />
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>0 €</span>
          <span>500 €</span>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        {probBadge(data.probability_label)}
        {data.gold_shield_active && (
          <Badge className="bg-warning/15 text-warning border-warning/30 gap-1">
            <Shield className="h-3 w-3" />
            Gold Shield
          </Badge>
        )}
        {data.eta_date && (
          <Badge variant="outline" className="gap-1 text-[10px]">
            <Calendar className="h-3 w-3" />
            ETA : {data.eta_date}
          </Badge>
        )}
        <span className="text-xs text-muted-foreground">
          {isFetching ? '...' : `Régime : ${data.regime_label} · RMC : ${formatCurrency(data.rmc_with_returns)}/mois`}
        </span>
      </div>

      {data.alert_message && (
        <div className="flex items-start gap-2 text-xs bg-warning/10 border border-warning/20 rounded-lg p-2.5">
          <AlertTriangle className="h-3.5 w-3.5 text-warning mt-0.5 shrink-0" />
          <span className="text-warning">{data.alert_message}</span>
        </div>
      )}

      {data.gold_shield_advice && (
        <div className="flex items-start gap-2 text-xs bg-warning/10 border border-warning/20 rounded-lg p-2.5">
          <Shield className="h-3.5 w-3.5 text-warning mt-0.5 shrink-0" />
          <span className="text-warning">{data.gold_shield_advice}</span>
        </div>
      )}

      <ProjectionCurve curve={data.curve} color={color} />
    </div>
  )
}
