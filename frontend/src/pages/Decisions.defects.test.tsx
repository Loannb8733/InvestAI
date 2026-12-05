import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import DecisionsPillar from '@/features/decisions/components/DecisionsPillar'
import { http } from '@/shared/api/http'
import { NOW, PLANNED_ORDERS, SIMULATE_BAD_WEIGHTS, decisionsRoutes } from '@/test/decisionsFixtures'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { chooseOption, reduceMotion, renderWithQuery } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const failure = () => ({ status: 500, data: { detail: 'boom' } })
const count = (route: string) => calls.filter((c) => `${c.method} ${c.url}` === route).length
const called = (route: string) => () => count(route) > 0
const shown = (text: string | RegExp) => () => screen.queryByText(text) !== null
const writes = () => calls.filter((c) => c.method !== 'GET')
const button = (name: string | RegExp, index = 0) => screen.getAllByRole('button', { name })[index]
const dialog = () => screen.getByRole('dialog')
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const page = () => visibleText(document.body).join(' ')
const expand = (name: string) => fireEvent.click(button(`Déplier le détail de ${name}`))

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open(ready: () => boolean = () => called('GET /strategies')() && called('GET /predictions/planned-orders')()) {
  renderWithQuery(<DecisionsPillar />)
  await until(ready)
  calls.length = 0
}

async function freeStrategy() {
  await open()
  fireEvent.click(button(/Stratégie libre/))
  await screen.findByRole('dialog')
}

async function simulatedVca() {
  await open()
  fireEvent.click(button('Simuler une stratégie'))
  await screen.findByRole('dialog')
  chooseOption(within(dialog()).getByRole('combobox', { name: 'Modèle' }), 'Value averaging (VCA)')
  type('Actif', 'sol')
  type('Hausse de la valeur visée par échéance (€)', '40')
  chooseOption(within(dialog()).getByRole('combobox', { name: 'Fréquence' }), 'Chaque mois')
  type('Nombre d’échéances', '4')
  type('Première échéance', '2026-11-01')
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(decisionsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Décisions — une seule information par échec', () => {
  it('dit que les stratégies sont indisponibles au lieu de dire qu’il n’y en a aucune', async () => {
    routes['GET /strategies'] = failure
    await open(shown('Impossible de charger les stratégies'))
    await pause(1500)
    expect(toasts).toEqual([])
    expect(page()).not.toContain('Aucune stratégie programmée')
  })

  it('ne notifie pas des ordres indisponibles déjà signalés dans la carte', async () => {
    routes['GET /predictions/planned-orders'] = failure
    await open(shown('Erreur lors du chargement des ordres planifiés'))
    await pause(1500)
    expect(toasts).toEqual([])
  })

  it('signale un ordre refusé une seule fois', async () => {
    routes['PATCH /predictions/planned-orders/po1'] = failure
    await open()
    fireEvent.click(button(/Exécuté/))
    await until(() => toasts.length > 0)
    expect(toasts).toEqual([
      { variant: 'destructive', title: 'Ordre non mis à jour', description: 'Le serveur n’a pas répondu. Réessayez dans un instant.' },
    ])
  })

  it('ne notifie pas une performance indisponible déjà signalée dans la carte', async () => {
    routes['GET /strategies/id6/performance'] = failure
    await open()
    expand('DCA BTC/ETH')
    await until(shown('Performance indisponible pour cette stratégie.'))
    expect(toasts).toEqual([])
  })

  it('signale une création refusée une seule fois', async () => {
    routes['POST /strategies'] = () => ({ status: 400, data: { detail: 'Nom déjà utilisé' } })
    await freeStrategy()
    type('Nom de la stratégie', 'Renfort')
    fireEvent.click(within(dialog()).getByRole('button', { name: /Créer la stratégie/ }))
    await until(() => toasts.length > 0)
    expect(toasts).toEqual([{ variant: 'destructive', title: 'Stratégie non créée', description: 'Nom déjà utilisé' }])
  })

  it('montre la seule erreur de validation du serveur dans le simulateur', async () => {
    routes['POST /strategies/simulate'] = () => ({ status: SIMULATE_BAD_WEIGHTS.status, data: SIMULATE_BAD_WEIGHTS.body })
    await open()
    fireEvent.click(button('Simuler une stratégie'))
    await screen.findByRole('dialog')
    type('Actif 1', 'btc')
    type('Part (%) 1', '70')
    type('Budget par échéance (€)', '50')
    fireEvent.click(within(dialog()).getByRole('button', { name: /Calculer l’aperçu/ }))
    await until(() => screen.queryByRole('alert') !== null)
    expect(toasts).toEqual([])
    expect(screen.getByRole('alert').textContent).toBe('Les pourcentages doivent totaliser 100 % (actuellement 70 %)')
  })

  it('n’affiche pas le détail brut d’une erreur serveur à l’enregistrement', async () => {
    routes['POST /strategies/from-template'] = failure
    await simulatedVca()
    fireEvent.click(within(dialog()).getByRole('button', { name: /Calculer l’aperçu/ }))
    await until(shown('Nom de la stratégie'))
    type('Nom de la stratégie', 'VCA SOL')
    fireEvent.click(button('Enregistrer la stratégie'))
    await until(() => screen.queryByRole('alert') !== null)
    expect(toasts).toEqual([])
    expect(screen.getByRole('alert').textContent).toBe('Le serveur n’a pas répondu. Réessayez dans un instant.')
  })

  it('signale un archivage, une échéance et un montant refusés', async () => {
    routes['PATCH /strategies/id21/reject'] = failure
    for (const id of ['id15', 'id17', 'id18', 'id19']) routes[`PATCH /strategies/actions/${id}`] = failure
    await open()
    fireEvent.click(button('Archiver la stratégie VCA Contrarian — 2 actifs'))
    await until(() => toasts.length === 1)
    expand('VCA SOL')
    fireEvent.click(button(/^Fait$/))
    await until(() => toasts.length === 2)
    fireEvent.click(button('Saisir le montant'))
    const field = screen.getByRole('spinbutton')
    fireEvent.change(field, { target: { value: '55' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    await until(() => toasts.length === 3)
    expect(toasts.map((t) => t.title)).toEqual(['Stratégie non archivée', 'Échéance non mise à jour', 'Montant non modifié'])
  })
})

describe('Décisions — suppression', () => {
  it('demande confirmation avant de supprimer une stratégie', async () => {
    await open()
    fireEvent.click(button('Supprimer la stratégie Vide'))
    const confirm = await screen.findByRole('alertdialog')
    await pause(100)
    expect(writes()).toEqual([])
    expect(visibleText(confirm).join(' ')).toContain('Vide')
    fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' }))
    await until(called('DELETE /strategies/id4'))
    expect(toasts).toEqual([{ title: 'Stratégie supprimée' }])
  })

  it('signale une suppression refusée', async () => {
    routes['DELETE /strategies/id4'] = failure
    await open()
    fireEvent.click(button('Supprimer la stratégie Vide'))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0)
    expect(toasts.map((t) => t.title)).toEqual(['Stratégie non supprimée'])
  })
})

describe('Décisions — stratégie libre', () => {
  it('relie chaque libellé à son champ', async () => {
    await freeStrategy()
    const form = within(dialog())
    expect(form.getByLabelText('Type').getAttribute('role')).toBe('combobox')
    expect(form.getByLabelText('Devise').getAttribute('role')).toBe('combobox')
    for (const label of ['Symbole', 'Montant', 'Raison / Note']) expect(form.getByLabelText(label).tagName).toBe('INPUT')
  })

  it('propose des types d’action en français et garde leur code', async () => {
    await freeStrategy()
    type('Nom de la stratégie', 'Attente')
    chooseOption(within(dialog()).getByLabelText('Type'), 'CONSERVER')
    expect(screen.queryByText('HOLD')).toBeNull()
    fireEvent.click(within(dialog()).getByRole('button', { name: /Créer la stratégie/ }))
    await until(() => writes().length > 0)
    expect(writes()[0].body).toMatchObject({ actions: [{ action: 'HOLD' }] })
  })
})

describe('Décisions — lecture', () => {
  it('écrit la performance en français', async () => {
    await open()
    expand('Conviction buy — BTC')
    await until(called('GET /strategies/id24/performance'))
    await until(shown(/Performance \(P&L\)/))
    const text = page()
    expect(text).toMatch(/\+10,03\s%/)
    expect(text).toMatch(/-30,09\s%|−30,09\s%/)
    expect(text).toMatch(/100\s%/)
    expect(text).toContain('2 exécutées · 0 ignorée · 0 en attente')
    expect(text).not.toMatch(/exéc\.|ign\.|att\./)
  })

  it('traduit l’action d’une ligne de performance', async () => {
    await open()
    expand('DCA BTC/ETH')
    await until(shown(/Performance \(P&L\)/))
    const table = screen.getByRole('columnheader', { name: 'P&L / Impact' }).closest('table') as HTMLElement
    expect(visibleText(table)).toContain('Achat')
    expect(visibleText(table)).not.toContain('BUY')
  })

  it('traduit le régime d’un ordre planifié', async () => {
    routes['GET /predictions/planned-orders'] = ok([{ ...PLANNED_ORDERS[0], alpha_score: 72, regime: 'bottom' }])
    await open()
    expect(page()).toContain('Alpha 72 · Creux')
    expect(page()).not.toContain('bottom')
  })

  it('dit qu’une stratégie dépliée n’a aucune action', async () => {
    await open()
    expand('Vide')
    expect(page()).toContain('Aucune action dans cette stratégie.')
  })
})
