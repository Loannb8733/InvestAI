import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Wallet,
  BarChart3,
  Shield,
  ChevronRight,
  ChevronLeft,
  Check,
  TrendingUp,
  PieChart,
  FileText,
} from 'lucide-react'

const storageKey = (userId?: string) =>
  userId ? `investai-onboarding-done-${userId}` : 'investai-onboarding-done'

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its wizard; HMR-only warning
export function useOnboarding(userId?: string) {
  const key = storageKey(userId)
  const done = localStorage.getItem(key) === 'true'
  const markDone = () => localStorage.setItem(key, 'true')
  return { showOnboarding: !done, markDone }
}

const steps = [
  {
    title: 'Bienvenue sur InvestAI',
    description: 'Ta plateforme de gestion et d\'analyse d\'investissements. Suis ce guide pour bien commencer.',
    icon: TrendingUp,
    content: (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {/* Ce que l'application gère réellement. Les cartes annonçaient
              Actions, ETF et Immobilier — aucun de ces parcours n'existe — et
              passaient sous silence le Crowdfunding, qui lui existe. */}
          {[
            { icon: Wallet, label: 'Crypto', desc: 'Bitcoin, Ethereum, et tes cold wallets' },
            { icon: PieChart, label: 'Crowdfunding', desc: 'Projets, échéanciers, coupons' },
            { icon: BarChart3, label: 'Analyses IA', desc: 'Régimes de marché, signaux, risque' },
            { icon: Shield, label: 'Fiscalité', desc: 'Déclaration 2086, plus-values' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/50">
              <item.icon className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Crypto et crowdfunding réunis dans un même tableau de bord, avec leur
          fiscalité et leurs analyses.
        </p>
      </div>
    ),
  },
  {
    title: 'Ajoute ton premier portefeuille',
    description: 'Commence par créer un portefeuille et y ajouter tes actifs.',
    icon: Wallet,
    content: (
      <div className="space-y-4">
        <ol className="space-y-3">
          {[
            'Va dans Portefeuille et clique sur « Nouveau portefeuille »',
            'Donne-lui un nom (ex. : « Crypto long terme », « Crowdfunding »)',
            'Ajoute tes actifs avec leur quantité et leur prix d\'achat',
            'Ajoute tes transactions pour un suivi précis',
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {i + 1}
              </span>
              <span className="text-sm">{step}</span>
            </li>
          ))}
        </ol>
        <div className="rounded-lg border border-accent/20 bg-accent/5 p-3">
          <p className="text-xs text-accent">
            Astuce : connecte tes exchanges (Binance, Kraken…) depuis l’onglet Exchanges du portefeuille pour importer automatiquement tes positions.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: 'Suis ta performance',
    description: 'L’accueil te donne une vue globale de ton patrimoine.',
    icon: BarChart3,
    content: (
      <div className="space-y-4">
        <div className="space-y-2">
          {[
            { label: 'Accueil', desc: 'Vue globale : valeur totale, plus-values, graphiques' },
            { label: 'Analyses', desc: 'Sharpe, Sortino, VaR, corrélations, Monte Carlo, Beta' },
            { label: 'Prédictions IA', desc: 'Prévisions de prix par ensemble de modèles (Prophet, XGBoost, ARIMA)' },
            { label: 'Simulations', desc: 'FIRE, projections, DCA — teste tes stratégies' },
          ].map((item) => (
            <div key={item.label} className="flex items-start gap-2 p-2 rounded border">
              <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div>
                <span className="text-sm font-medium">{item.label}</span>
                <span className="text-xs text-muted-foreground ml-1">— {item.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    title: 'Rapports et fiscalité',
    description: 'Génère tes rapports de performance et tes déclarations fiscales.',
    icon: FileText,
    content: (
      <div className="space-y-4">
        <div className="space-y-2">
          {[
            { label: 'Rapport de performance', desc: 'PDF/Excel avec toutes tes métriques' },
            { label: 'Déclaration fiscale 2086', desc: 'Plus-values crypto calculées selon la méthode PMP imposée par le fisc' },
            { label: 'Estimation d\'impôt', desc: 'PFU 31,4 % (12,8 % IR + 18,6 % PS) calculé automatiquement' },
            { label: 'Alertes', desc: 'Configure des alertes de prix et de performance' },
          ].map((item) => (
            <div key={item.label} className="flex items-start gap-2 p-2 rounded border">
              <Check className="h-4 w-4 text-gain mt-0.5 shrink-0" />
              <div>
                <span className="text-sm font-medium">{item.label}</span>
                <span className="text-xs text-muted-foreground ml-1">— {item.desc}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-gain/20 bg-gain/5 p-3">
          <p className="text-xs text-gain">
            Tout est prêt ! Clique sur « Commencer » pour ajouter ton premier actif.
          </p>
        </div>
      </div>
    ),
  },
]

export default function OnboardingWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0)
  const navigate = useNavigate()
  const current = steps[step]
  const Icon = current.icon
  const isLast = step === steps.length - 1

  const handleComplete = () => {
    onComplete()
    navigate('/portfolio')
  }

  const handleSkip = () => {
    onComplete()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30">
      <Card className="w-full max-w-lg mx-4 shadow-md">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">{current.title}</CardTitle>
              <CardDescription>{current.description}</CardDescription>
            </div>
          </div>
          {/* Progress dots */}
          <div className="flex gap-1.5 pt-3">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i <= step ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <div className="min-h-[240px]">{current.content}</div>
          <div className="flex items-center justify-between pt-4 border-t mt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStep((s) => s - 1)}
              disabled={step === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Précédent
            </Button>
            <span className="text-xs text-muted-foreground">
              {step + 1} / {steps.length}
            </span>
            {isLast ? (
              <Button size="sm" onClick={handleComplete}>
                Commencer
                <Check className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button size="sm" onClick={() => setStep((s) => s + 1)}>
                Suivant
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
          {/* Skip link */}
          <div className="text-center pt-2">
            <button
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              onClick={handleSkip}
            >
              Passer le guide
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
