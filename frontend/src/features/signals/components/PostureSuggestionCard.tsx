import { Badge } from '@/components/ui/badge'
import { Lightbulb } from 'lucide-react'
import { percent } from '@/shared/lib/numberFormat'
import type { MarketCycle } from '../types'

interface Posture {
  title: string
  text: string
  toneClasses: string
}

const ACCUMULATION: Posture = {
  title: 'Accumulation progressive',
  text:
    'Les prix sont décotés — historiquement une zone favorable au DCA/VCA sur les actifs à fort alpha. ' +
    'Les signaux de vente sont à relativiser dans cette phase.',
  toneClasses: 'border-accent/30 bg-accent/5',
}

const TAKE_PROFITS: Posture = {
  title: 'Préparer les prises de profits',
  text:
    'Marché en phase haussière — laissez courir les positions mais préparez vos niveaux de sortie : ' +
    'gains partiels sécurisés et stop-loss remontés.',
  toneClasses: 'border-warning/30 bg-warning/5',
}

const SECURE_GAINS: Posture = {
  title: 'Sécuriser une partie des gains',
  text:
    'Signes de sommet détectés — envisagez de sécuriser une partie des gains et de garder du cash ' +
    'pour accumuler au prochain creux.',
  toneClasses: 'border-loss/30 bg-loss/5',
}

const POSTURES: Record<string, Posture> = {
  bearish: ACCUMULATION,
  markdown: ACCUMULATION,
  accumulation: ACCUMULATION,
  bullish: TAKE_PROFITS,
  markup: TAKE_PROFITS,
  top: SECURE_GAINS,
  topping: SECURE_GAINS,
  distribution: SECURE_GAINS,
}

const MIN_CONFIDENCE = 0.5

export default function PostureSuggestionCard({ marketCycle }: { marketCycle: MarketCycle | undefined }) {
  const regime = marketCycle?.market_regime
  const confidence = regime?.confidence ?? 0
  const posture = regime ? POSTURES[regime.dominant_regime] : undefined

  if (!posture || confidence <= MIN_CONFIDENCE) return null

  return (
    <div className={`rounded-lg border p-3 flex items-start gap-3 ${posture.toneClasses}`}>
      <Lightbulb className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium flex items-center gap-2 flex-wrap">
          <span className="text-xs uppercase tracking-wide text-muted-foreground">
            Suggestion de posture
          </span>
          {posture.title}
          <Badge variant="secondary" className="text-xs">
            Confiance {percent(confidence * 100, 0)}
          </Badge>
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {posture.text} Suggestion statistique — pas un conseil d'investissement.
        </p>
      </div>
    </div>
  )
}
