import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import type { HarvestRow } from '../../types'
import HarvestTable from './HarvestTable'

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
          Art. 150 VH bis : les moins-values crypto ne s'imputent que sur les plus-values crypto
          de la même année ({fiscalYear}) — aucun report possible. Économie plafonnée à la PV nette
          imposable restante ({netPlusValueYtd !== null ? formatCurrency(netPlusValueYtd) : 'indisponible'} en {fiscalYear}).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {netPlusValueYtd !== null && netPlusValueYtd <= 0 && (
          <Notice>
            Aucune PV crypto imposable en {fiscalYear} à compenser — les MV crypto ne se reportent pas.
            Vendre ces positions maintenant n'apporterait aucune économie d'impôt.
          </Notice>
        )}
        {netPlusValueYtd === null && (
          <Notice>
            Synthèse fiscale {fiscalYear} indisponible : le plafond d'imputation crypto ne peut pas
            être calculé. Aucune économie n'est affichée pour éviter un chiffre surestimé.
          </Notice>
        )}
        <HarvestTable rows={rows} />
        <p className="text-xs text-muted-foreground">
          Vendre contre un stablecoin ou du fiat uniquement (une cession crypto→crypto n'est pas un
          fait générateur d'imposition et ne cristallise donc pas la moins-value).
          Attention : c'est une cession imposable au sens de l'art. 150 VH bis.
        </p>
      </CardContent>
    </Card>
  )
}

export function TitresHarvestCard({ rows }: { rows: HarvestRow[] }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Opportunités titres (actions, ETF…)</CardTitle>
        <CardDescription>
          Positions en moins-value pouvant réduire votre impôt (flat tax 30 %)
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
