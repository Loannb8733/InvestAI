import { AlertTriangle, ArrowRightLeft, Loader2, Scale } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { CRYPTO_CLASS_COLORS, CRYPTO_CLASS_LABELS } from '@/lib/constants'
import { CATEGORY_KEYS, type useRebalancing } from '../../useRebalancing'

type Props = Pick<
  ReturnType<typeof useRebalancing>,
  'targets' | 'totalPct' | 'isValid' | 'updateTarget' | 'saving' | 'loading' | 'handleSaveTargets' | 'handleCompute'
>

function TargetInput({ id, value, onChange }: { id: string; value: number; onChange: (key: string, v: number) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full inline-block"
            style={{ backgroundColor: CRYPTO_CLASS_COLORS[id] || 'oklch(var(--muted-foreground))' }}
          />
          {CRYPTO_CLASS_LABELS[id] || id}
        </label>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            max={100}
            value={value}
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
        className="cursor-pointer"
      />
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_KEYS.map((key) => (
            <TargetInput key={key} id={key} value={targets[key]} onChange={updateTarget} />
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Total :</span>
            <Badge variant={isValid ? 'default' : 'destructive'}>
              {totalPct}%
            </Badge>
            {!isValid && (
              <span className="text-sm text-destructive flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                Doit être 100%
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={props.handleSaveTargets}
              disabled={!isValid || saving}
              title="Enregistre cette allocation comme cible : le dashboard suivra vos écarts"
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
