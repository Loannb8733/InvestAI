import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * UX-04 — convention : toute page critique rend un état d'erreur.
 *
 * Une `useQuery` qui rejette ne lève rien pendant le rendu : le RouteErrorBoundary
 * ne la rattrape pas. Sans état explicite, la page reste vide ou tourne
 * indéfiniment, et l'utilisateur ne peut ni comprendre ni réessayer.
 *
 * On lit la source plutôt que de monter les pages : les monter exigerait de mocker
 * toute la couche API, alors que la régression à verrouiller est déclarative —
 * une page critique qui interroge l'API sans prévoir l'échec.
 */

const CRITIQUES = [
  'DashboardPage',
  'CalendarPage',
  'MasterDashboardPage',
  'NotesPage',
  'PortfolioPage',
  'TransactionsPage',
  'AlertsPage',
  'AdminPage',
  'features/crowdfunding/overview/OverviewTab',
  'features/crowdfunding/performance/PerformanceTab',
  'GoalsPage',
  'SimulationsPage',
  'features/crowdfunding/projects/ProjectsTab',
] as const

/**
 * Pages sans état d'erreur — par choix, non par oubli.
 *
 * Leur requête est SECONDAIRE et dispose déjà d'un repli :
 * - ReportsPage : `yearsData` alimente un sélecteur d'années, avec
 *   `|| [new Date().getFullYear()]` — la page reste utilisable si la requête échoue ;
 * - SettingsPage : `investorProfile` pré-remplit un formulaire ; en cas d'échec les
 *   champs restent vides et la saisie fonctionne.
 *
 * Substituer un écran d'erreur à une page fonctionnelle dégraderait l'expérience.
 * La convention vise les requêtes dont dépend le contenu principal, pas toutes les
 * requêtes.
 */
const DEGRADATION_GRACIEUSE = ['ReportsPage', 'SettingsPage'] as const

const lireModule = (chemin: string) => {
  const fichier = ['.tsx', '.ts'].map((ext) => resolve(process.cwd(), `src/${chemin}${ext}`)).find(existsSync)
  return fichier ? readFileSync(fichier, 'utf-8') : ''
}

const lireFeature = (chemin: string) => {
  const src = lireModule(chemin)
  const dossier = chemin.slice(0, chemin.lastIndexOf('/'))
  const voisins = [...src.matchAll(/from '\.\/([^']+)'/g)].map(([, nom]) => lireModule(`${dossier}/${nom}`))
  return [src, ...voisins].join('\n')
}

const source = (page: string) => {
  const src = page.includes('/') ? lireFeature(page) : lireModule(`pages/${page}`)
  const features = [...src.matchAll(/from '@\/(features\/[^']+)'/g)].map(([, chemin]) => lireFeature(chemin))
  return [src, ...features].join('\n')
}

const composant = () =>
  readFileSync(resolve(process.cwd(), 'src/components/ui/query-error-state.tsx'), 'utf-8')

describe('états d’erreur des pages critiques', () => {
  it.each(CRITIQUES)('%s interroge bien l’API', (page) => {
    // Garde-fou : si la page cesse d'utiliser useQuery, le test suivant
    // passerait à vide et ne protégerait plus rien.
    expect(source(page)).toContain('useQuery')
  })

  it.each(CRITIQUES)('%s rend un état d’erreur', (page) => {
    // On cherche un USAGE, pas un import : `import QueryErrorState …` resté en
    // place après suppression du rendu suffisait à valider le test à tort.
    const src = source(page)
    const gere = /<QueryErrorState|isError|error &&|error \?/.test(src)
    expect(gere, `${page} n’affiche rien quand sa requête échoue`).toBe(true)
  })

  it('le composant partagé propose de réessayer', () => {
    expect(composant()).toContain('onRetry')
    // Il s'appuie sur EmptyState : une seule apparence pour tous les états de page.
    expect(composant()).toContain('EmptyState')
  })

  it('le détail technique reste masqué en production', () => {
    // Un message d'exception expose des chemins et des internes (cf. SEC-02).
    expect(composant()).toContain('import.meta.env.DEV')
  })

  it.each(DEGRADATION_GRACIEUSE)('%s garde un repli plutôt qu’un écran d’erreur', (page) => {
    // On vérifie le repli, pas son absence : c'est lui qui rend l'écran d'erreur
    // inutile. S'il disparaissait, la page deviendrait muette en cas d'échec.
    const src = source(page)
    const repli = /\|\|\s|\?\?\s|\?\./.test(src)
    expect(repli, `${page} n’a plus de valeur de repli : un état d’erreur devient nécessaire`).toBe(true)
  })
})
