import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { percent } from '@/shared/lib/numberFormat'
import type { ModelAccuracy } from '../types'

const LEVEL_LABEL = { high: 'Haute', medium: 'Modérée', low: 'Indicative' }
const LEVEL_VARIANT = { high: 'default', medium: 'secondary', low: 'outline' } as const

export default function ConfidenceBadge({ accuracy }: { accuracy: ModelAccuracy }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex cursor-help">
            <Badge variant={LEVEL_VARIANT[accuracy.level]} className="text-xs">
              Confiance : {LEVEL_LABEL[accuracy.level]}
            </Badge>
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          {accuracy.hitRate != null ? (
            <>
              <p className="text-xs font-medium">Précision historique du modèle</p>
              <p className="text-xs mt-1">
                Direction correcte : {percent(accuracy.hitRate, 0)}
                {accuracy.mape != null && <> · MAPE : {percent(accuracy.mape, 1)}</>}
                {accuracy.source === 'predictions' && <> (moyenne par actif)</>}
              </p>
              {accuracy.level === 'low' && (
                <p className="text-xs text-muted-foreground mt-1">
                  Précision historique insuffisante (moins de 50 % de directions correctes).
                </p>
              )}
            </>
          ) : (
            <p className="text-xs">
              Précision historique insuffisante — pas encore assez de prédictions vérifiées pour évaluer le modèle.
            </p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
