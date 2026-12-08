import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CRYPTO_CLASS_COLORS } from '@/lib/constants'
import { currencySymbol, formatCurrency } from '@/lib/utils'
import type { RebalanceCategory } from '../../types'
import { classLabel, percent, signedPercent } from './format'

function DriftRow({ cat, currency }: { cat: RebalanceCategory; currency: string }) {
  return (
    <tr className="border-b last:border-0">
      <td className="py-2 px-3 flex items-center gap-2">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: CRYPTO_CLASS_COLORS[cat.category] || 'oklch(var(--muted-foreground))' }}
        />
        {classLabel(cat.category)}
      </td>
      <td className="text-right py-2 px-3">{formatCurrency(cat.current_value, currency)}</td>
      <td className="text-right py-2 px-3">{percent(cat.current_pct)}</td>
      <td className="text-right py-2 px-3">{percent(cat.target_pct)}</td>
      <td className={`text-right py-2 px-3 font-medium ${
        Math.abs(cat.drift_pct) < 3
          ? 'text-gain'
          : 'text-loss'
      }`}>
        {signedPercent(cat.drift_pct)}
      </td>
      <td className={`text-right py-2 px-3 ${
        cat.drift_eur > 0 ? 'text-loss' : 'text-gain'
      }`}>
        {cat.drift_eur > 0 ? '+' : ''}{formatCurrency(cat.drift_eur, currency)}
      </td>
    </tr>
  )
}

export default function DriftTable({ categories, currency }: { categories: RebalanceCategory[]; currency: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Écarts d'allocation</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th scope="col" className="text-left py-2 px-3">Catégorie</th>
                <th scope="col" className="text-right py-2 px-3">Valeur</th>
                <th scope="col" className="text-right py-2 px-3">Actuel</th>
                <th scope="col" className="text-right py-2 px-3">Cible</th>
                <th scope="col" className="text-right py-2 px-3">Écart</th>
                <th scope="col" className="text-right py-2 px-3">{`Écart (${currencySymbol(currency)})`}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <DriftRow key={cat.category} cat={cat} currency={currency} />
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
