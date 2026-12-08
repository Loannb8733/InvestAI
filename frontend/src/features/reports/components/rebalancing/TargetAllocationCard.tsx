import { AlertTriangle, ArrowRightLeft, Info, Loader2, Scale } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { CRYPTO_CLASS_COLORS } from '@/lib/constants'
import { CATEGORY_KEYS, type useRebalancing } from '../../useRebalancing'
import { classLabel, wholePercent } from './format'

type Props = Pick<
  ReturnType<typeof useRebalancing>,
  | 'targets'
  | 'totalPct'
  | 'isValid'
  | 'updateTarget'
  | 'saving'
  | 'loading'
  | 'handleSaveTargets'
  | 'handleCompute'
  | 'unavailable'
  | 'late'
  | 'restoreSaved'
>

function TargetInput({ id, value, onChange }: { id: string; value: number; onChange: (key: string, v: number) => void }) {
  const label = classLabel(id)
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full inline-block"
            style={{ backgroundColor: CRYPTO_CLASS_COLORS[id] || 'oklch(var(--muted-foreground))' }}
          />
          {label}
        </span>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            max={100}
            value={value}
            aria-label={`${label}, part cible en %`}
            onChange={(e) => onChange(id, parseInt(e.target.value) || 0)}
            className="w-16 h-8 text-right text-sm"
          />
          <span className="text-sm text-muted-foreground">%</span>
        </div>
      </div>
      <Slider
        value={[value]}
        onValueChange={([v]) => onChange(id, v)}
        max={100}
        step={1}
        aria-label={`${label}, curseur de part cible`}
        className="cursor-pointer"
      />
    </div>
  )
}

function Notices({ unavailable, late, restoreSaved }: Pick<Props, 'unavailable' | 'late' | 'restoreSaved'>) {
  if (!unavailable && !late) return null
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-3 text-sm" role="status">
      <Info className="h-4 w-4" />
      {unavailable && <span>Ta cible enregistrée n’a pas pu être chargée : valeurs par défaut affichées.</span>}
      {late && (
        <>
          <span>Ta cible enregistrée est arrivée après ta saisie : ta saisie est conservée.</span>
          <Button variant="link" size="sm" className="h-auto p-0" onClick={restoreSaved}>
            Reprendre la cible enregistrée
          </Button>
        </>
      )}
    </div>
  )
}

export default function TargetAllocationCard(props: Props) {
  const { targets, totalPct, isValid, updateTarget, saving, loading } = props
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Scale className="h-5 w-5" />
          Allocation cible
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Notices unavailable={props.unavailable} late={props.late} restoreSaved={props.restoreSaved} />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_KEYS.map((key) => (
            <TargetInput key={key} id={key} value={targets[key]} onChange={updateTarget} />
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Total :</span>
            <Badge variant={isValid ? 'default' : 'destructive'}>
              {wholePercent(totalPct)}
            </Badge>
            {!isValid && (
              <span className="text-sm text-destructive flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {'Le total doit faire 100 %'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={props.handleSaveTargets}
              disabled={!isValid || saving}
              title="Enregistre cette allocation comme cible : le tableau de bord suivra tes écarts"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Scale className="h-4 w-4 mr-2" />
              )}
              Définir comme cible
            </Button>
            <Button onClick={props.handleCompute} disabled={!isValid || loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <ArrowRightLeft className="h-4 w-4 mr-2" />
              )}
              Calculer
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
