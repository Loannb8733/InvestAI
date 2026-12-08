import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CRYPTO_CLASS_COLORS } from '@/lib/constants'
import { formatCurrency } from '@/lib/utils'
import type { RebalanceCategory } from '../../types'

function DriftRow({ cat }: { cat: RebalanceCategory }) {
  return (
    <tr className="border-b last:border-0">
      <td className="py-2 px-3 flex items-center gap-2">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: CRYPTO_CLASS_COLORS[cat.category] || 'oklch(var(--muted-foreground))' }}
        />
        {cat.label}
      </td>
      <td className="text-right py-2 px-3">{formatCurrency(cat.current_value)}</td>
      <td className="text-right py-2 px-3">{cat.current_pct.toFixed(1)}%</td>
      <td className="text-right py-2 px-3">{cat.target_pct.toFixed(1)}%</td>
      <td className={`text-right py-2 px-3 font-medium ${
        Math.abs(cat.drift_pct) < 3
          ? 'text-gain'
          : 'text-loss'
      }`}>
        {cat.drift_pct > 0 ? '+' : ''}{cat.drift_pct.toFixed(1)}%
      </td>
      <td className={`text-right py-2 px-3 ${
        cat.drift_eur > 0 ? 'text-loss' : 'text-gain'
      }`}>
        {cat.drift_eur > 0 ? '+' : ''}{formatCurrency(cat.drift_eur)}
      </td>
    </tr>
  )
}

export default function DriftTable({ categories }: { categories: RebalanceCategory[] }) {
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
                <th scope="col" className="text-right py-2 px-3">Écart EUR</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <DriftRow key={cat.category} cat={cat} />
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
