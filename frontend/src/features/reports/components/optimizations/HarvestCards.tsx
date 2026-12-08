import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { HarvestRow } from '../../types'
import HarvestTable from './HarvestTable'
import { money } from './format'

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-md bg-muted px-3 py-2">
      <AlertTriangle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
      <p className="text-xs text-muted-foreground">{children}</p>
    </div>
  )
}

interface CryptoProps {
  rows: HarvestRow[]
  fiscalYear: number
  netPlusValueYtd: number | null
}

export function CryptoHarvestCard({ rows, fiscalYear, netPlusValueYtd }: CryptoProps) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Opportunités crypto</CardTitle>
        <CardDescription>
          Art. 150 VH bis : les moins-values crypto ne s’imputent que sur les plus-values crypto
          de la même année ({fiscalYear}) — aucun report possible. Économie plafonnée à la plus-value nette
          imposable restante ({netPlusValueYtd !== null ? money(netPlusValueYtd) : 'indisponible'} en {fiscalYear}).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {netPlusValueYtd !== null && netPlusValueYtd <= 0 && (
          <Notice>
            Aucune plus-value crypto imposable en {fiscalYear} à compenser — les moins-values crypto ne se reportent pas.
            Vendre ces positions maintenant n’apporterait aucune économie d’impôt.
          </Notice>
        )}
        {netPlusValueYtd === null && (
          <Notice>
            Synthèse fiscale {fiscalYear} indisponible : le plafond d’imputation crypto ne peut pas
            être calculé. Aucune économie n’est affichée pour éviter un chiffre surestimé.
          </Notice>
        )}
        <HarvestTable rows={rows} />
        <p className="text-xs text-muted-foreground">
          Pour réaliser la moins-value, vends contre des euros ou une autre monnaie officielle : un échange
          contre une autre crypto, stablecoins compris, est en sursis d’imposition et ne réalise rien.
          La vente contre des euros est une cession imposable au sens de l’art. 150 VH bis.
        </p>
      </CardContent>
    </Card>
  )
}

export function TitresHarvestCard({ rows, rateText }: { rows: HarvestRow[]; rateText: string }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Opportunités titres (actions, ETF…)</CardTitle>
        <CardDescription>
          Positions en moins-value pouvant réduire ton impôt ({rateText})
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <HarvestTable rows={rows} />
        <p className="text-xs text-muted-foreground">
          Les moins-values sur titres sont imputables sur les plus-values de même nature et
          reportables pendant 10 ans (art. 150-0 D).
        </p>
      </CardContent>
    </Card>
  )
}
