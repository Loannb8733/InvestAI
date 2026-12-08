import { AlertTriangle, Sparkles } from 'lucide-react'

export default function ProvenanceAnalyse({ source }: { source?: string | null }) {
  if (!source) return null

  const statique = source === 'statique'
  return (
    <div
      className={
        'flex items-start gap-2 rounded-md border px-3 py-2 text-sm ' +
        (statique
          ? 'border-warning/40 bg-warning/10 text-warning-foreground'
          : 'border-border bg-muted/40 text-muted-foreground')
      }
    >
      {statique ? <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> : <Sparkles className="h-4 w-4 shrink-0 mt-0.5" />}
      <span>
        {statique ? (
          <>
            <strong>Analyse sans IA.</strong> Aucun modèle n'a répondu : les chiffres viennent
            d'une extraction automatique du PDF, et les scores d'une grille fixe. À relire de
            près avant d'investir.
          </>
        ) : (
          <>Analyse produite par <strong>{source}</strong>.</>
        )}
      </span>
    </div>
  )
}
