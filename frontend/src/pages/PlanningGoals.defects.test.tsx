import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, openPlanning, pause, shown, until } from '@/test/planningHarness'
import GOAL_PROJECTION from '@/test/planning/goalProjection.json'
import { GOAL_ID, GOALS, NOW, goalsRoutes } from '@/test/planningFixtures'
import { reduceMotion } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/line', () => ({
  ResponsiveLine: ({ data }: { data: Array<{ id: string; data: unknown[] }> }) => (
    <p>{`Courbe : ${data.map((s) => `${s.id} ${s.data.length} points`).join(', ')}`}</p>
  ),
}))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const [HOME, SAVINGS] = GOALS
const INVITE = 'Indique ton effort mensuel pour voir quand tu atteindras cet objectif.'
const text = (root: HTMLElement = document.body) => visibleText(root).join(' ')
const has = (part: string) => () => text().includes(part)
const open = (ready: () => boolean = shown(HOME.name)) => openPlanning('/goals', ready)
const contributions = () =>
  calls
    .filter((c) => c.url === `/goals/${GOAL_ID}/projection`)
    .map((c) => (c.params as { monthly_contribution: number }).monthly_contribution)

function goalButtons(name: string) {
  return within(screen.getByText(name).parentElement as HTMLElement).getAllByRole('button')
}

async function expand(goal: (typeof GOALS)[number]) {
  fireEvent.click(goalButtons(goal.name)[0])
  await until(() => calls.some((c) => c.url === `/goals/${goal.id}/projection`))
}

function typeEffort(value: string) {
  fireEvent.change(screen.getByLabelText(/Ton effort mensuel/), { target: { value } })
}

async function openForm() {
  fireEvent.click(screen.getByRole('button', { name: /Nouvel objectif/ }))
  return screen.findByRole('dialog')
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(goalsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Objectifs — une information par échec', () => {
  it('signale une liste indisponible en clair, sans notification', async () => {
    routes['GET /goals'] = failure
    await open(shown('Impossible de charger tes objectifs'))
    await pause(200)
    expect(toasts).toEqual([])
    expect(text()).not.toContain('Request failed')
    expect(text()).toContain('Le serveur n’a pas répondu. Réessaie dans un instant.')
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
  })

  it('annonce une synchronisation impossible une seule fois', async () => {
    routes[`POST /goals/${GOAL_ID}/sync`] = failure
    await open()
    fireEvent.click(goalButtons(HOME.name)[1])
    await until(() => toasts.length > 0)
    await pause(200)
    expect(toasts).toEqual([
      { variant: 'destructive', title: 'Objectif non synchronisé', description: 'Le serveur n’a pas répondu. Réessaie dans un instant.' },
    ])
  })

})

describe('Objectifs — projection', () => {
  it('annonce une projection indisponible sans notification et la réessaie', async () => {
    routes[`GET /goals/${GOAL_ID}/projection`] = failure
    await open()
    await expand(HOME)
    await until(has('Projection indisponible'))
    await pause(200)
    expect(toasts).toEqual([])
    routes[`GET /goals/${GOAL_ID}/projection`] = goalsRoutes()[`GET /goals/${GOAL_ID}/projection`]
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer la projection' }))
    await until(has('Courbe'))
  })

  it('explique une projection sans courbe', async () => {
    await open()
    await expand(SAVINGS)
    await until(has('Pas encore assez de données pour tracer une projection.'))
  })
})

describe('Objectifs — scénario de l’objectif', () => {
  it('compte les mois d’un objectif d’épargne', async () => {
    await open()
    await expand(SAVINGS)
    expect(visibleText(document.body)).not.toContain('0m')
    typeEffort('500')
    await until(has('dans 11 mois'))
    expect(text()).toContain(
      'Avec 500 €/mois et une stratégie prudente (environ 5 % par an), tu atteindrais 15 000 € dans 11 mois (septembre 2027).',
    )
  })

  it('part de la stratégie, des montants, de l’échéance et de l’effort de l’objectif', async () => {
    await open()
    await expand(HOME)
    for (const generic of ['Conservateur', 'Agressif', 'Scénarios avec', 'Or/Stables']) expect(text()).not.toContain(generic)
    typeEffort('500')
    await until(has('dans 3 ans 11 mois'))
    expect(text()).toContain(
      'Avec 500 €/mois et une stratégie modérée (environ 8 % par an), tu atteindrais 60 000 € dans 3 ans 11 mois (septembre 2030), après ta date limite de juin 2029.',
    )
  })
})

describe('Objectifs — effort mensuel', () => {
  it('démarre vide, sans curseur, et invite à saisir un effort', async () => {
    await open()
    await expand(HOME)
    await pause(200)
    expect(screen.queryByRole('slider')).toBeNull()
    expect(text()).toContain('Effort suggéré : 1 003 €')
    expect(screen.getByLabelText(/Ton effort mensuel/)).toHaveValue(null)
    expect(contributions()).toEqual([0])
    expect(text()).toContain(INVITE)
  })

  it('accepte un effort sans plafond et ne relance qu’une requête', async () => {
    await open()
    await expand(HOME)
    await pause(200)
    calls.length = 0
    for (const value of ['2', '20', '200', '2000']) typeEffort(value)
    await until(() => contributions().length > 0 && has('dans 1 an 4 mois')())
    await pause(400)
    expect(contributions()).toEqual([2000])
    expect(text()).toContain('tu atteindrais 60 000 € dans 1 an 4 mois (février 2028), avant ta date limite de juin 2029.')
  })
})

describe('Objectifs — libellés', () => {
  it('écrit les nombres en français', async () => {
    await open()
    expect(text()).toContain('40,5 %')
    expect(text()).toContain('60,0 %')
    expect(text()).not.toContain('40.5')
  })

  it('parle sans jargon', async () => {
    await open()
    await expand(HOME)
    await pause(200)
    expect(text()).toContain('Estimation probabiliste : objectif atteint vers sept. 2029')
    expect(text()).toContain('Contexte de marché : normal')
    for (const jargon of ['ETA', 'RMC', 'Régime', 'Gold Shield', 'DCA']) expect(text()).not.toContain(jargon)
    const dialog = await openForm()
    expect(text(dialog)).not.toContain('Épargne de Sécurité')
  })

  it('tutoie dans la création et la suppression', async () => {
    await open()
    const form = await openForm()
    expect(text(form)).toContain('Définis un objectif financier, sa stratégie et son échéance.')
    fireEvent.keyDown(form, { key: 'Escape' })
    await until(() => screen.queryByRole('dialog') === null)
    fireEvent.click(goalButtons(HOME.name)[2])
    const confirm = await screen.findByRole('alertdialog')
    expect(text(confirm)).toContain('Tu es sur le point de supprimer l’objectif')
    for (const formal of ['Vous', 'vous', 'votre', 'Définissez']) expect(text(confirm) + text(form)).not.toContain(formal)
  })

  it('nomme chaque bouton d’icône d’après son objectif', async () => {
    await open()
    for (const name of [
      `Voir la projection de « ${HOME.name} »`,
      `Synchroniser « ${HOME.name} »`,
      `Supprimer « ${HOME.name} »`,
    ]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
  })
})

describe('Objectifs — revue de la projection', () => {
  const project = (patch: Record<string, unknown>) => {
    routes[`GET /goals/${GOAL_ID}/projection`] = ok({ ...GOAL_PROJECTION, ...patch })
  }

  it('présente l’échéance comme une estimation et la tait si l’objectif n’est jamais atteint', async () => {
    await open()
    await expand(HOME)
    await pause(200)
    expect(text()).toContain('Estimation probabiliste : objectif atteint vers sept. 2029')
    cleanup()
    project({ eta_months: 120, eta_date: 'oct. 2036' })
    await open()
    await expand(HOME)
    await pause(200)
    expect(text()).not.toContain('oct. 2036')
  })

  it('durcit l’alerte quand la probabilité passe sous 50 %', async () => {
    project({ probability_on_track: 31.5, probability_label: 'Faible' })
    await open()
    await expand(HOME)
    await pause(200)
    expect(text()).toContain('À ce rythme, tu n’atteindras probablement pas ton objectif à temps : augmente ton effort mensuel.')
    expect(text()).not.toContain('reste incertain')
  })

  it('traite un effort nul comme un champ vide et refuse un effort négatif', async () => {
    await open()
    await expand(HOME)
    typeEffort('0')
    await pause(600)
    expect(text()).toContain(INVITE)
    expect(text()).not.toContain('Avec 0 €/mois')
    typeEffort('-50')
    await pause(600)
    expect(text()).toContain('Montant invalide : indique un effort positif.')
    expect(text()).not.toContain('tu atteindrais')
  })

  it('ne suggère pas un effort nul', async () => {
    project({ rmc_with_returns: 0 })
    await open()
    await expand(HOME)
    await pause(200)
    expect(text()).not.toMatch(/ffort suggéré[^.]*0 €/)
  })
})
