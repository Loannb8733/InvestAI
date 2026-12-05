import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import DecisionsPillar from '@/features/decisions/components/DecisionsPillar'
import { http } from '@/shared/api/http'
import { NOW, SIMULATE_BAD_WEIGHTS, SIMULATE_NO_HISTORY, decisionsRoutes } from '@/test/decisionsFixtures'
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
const writes = () => calls.filter((c) => c.method !== 'GET')
const button = (name: string | RegExp, index = 0) => screen.getAllByRole('button', { name })[index]
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const dialog = () => screen.getByRole('dialog')
const fill = (placeholder: string, value: string) =>
  fireEvent.change(within(dialog()).getByPlaceholderText(placeholder), { target: { value } })

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/decisions/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function open() {
  renderWithQuery(<DecisionsPillar />)
  await until(() => calls.some((c) => c.url === '/strategies'))
  calls.length = 0
}

async function simulator(template?: string) {
  await open()
  fireEvent.click(button('Simuler une stratégie'))
  await screen.findByRole('dialog')
  if (template) chooseOption(within(dialog()).getByRole('combobox', { name: 'Modèle' }), template)
}

function cadence(periods: string) {
  chooseOption(within(dialog()).getByRole('combobox', { name: 'Fréquence' }), 'Chaque mois')
  type('Nombre d’échéances', periods)
  type('Première échéance', '2026-11-01')
}

async function preview() {
  fireEvent.click(within(dialog()).getByRole('button', { name: /Calculer l’aperçu/ }))
  await until(() => writes().length > 0)
  return { calls: writes(), toasts, dialog: visibleText(dialog()) }
}

async function freeStrategy() {
  await open()
  fireEvent.click(button(/Stratégie libre/))
  await screen.findByRole('dialog')
  type('Nom de la stratégie', 'Renfort mensuel')
  type('Description / Règles', 'Renforcer BTC chaque mois')
  fill('BTC, ETH, SOL...', 'btc')
  fill('100', '100')
  fill('Ex: Accumuler pendant le bear market', 'Accumuler')
  fireEvent.click(within(dialog()).getByRole('button', { name: /Ajouter/ }))
  chooseOption(within(dialog()).getAllByRole('combobox')[2], 'CONSERVER')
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

describe('Décisions — stratégie libre', () => {
  it('crée une stratégie à partir des actions saisies', async () => {
    await freeStrategy()
    fireEvent.click(within(dialog()).getByRole('button', { name: /Créer la stratégie/ }))
    await until(() => writes().length > 0 && toasts.length > 0)
    await golden('creer_libre', { calls: writes(), toasts, open: screen.queryByRole('dialog') !== null })
  })

  it('signale une création refusée', async () => {
    routes['POST /strategies'] = failure
    await freeStrategy()
    fireEvent.click(within(dialog()).getByRole('button', { name: /Créer la stratégie/ }))
    await until(() => toasts.length > 0)
    await pause(100)
    await golden('creer_libre_refusee', { toasts, open: screen.queryByRole('dialog') !== null })
  })

  it('exige un nom avant de créer', async () => {
    await open()
    fireEvent.click(button(/Stratégie libre/))
    await screen.findByRole('dialog')
    const submit = within(dialog()).getByRole('button', { name: /Créer la stratégie/ }) as HTMLButtonElement
    await golden('creer_libre_sans_nom', { disabled: submit.disabled, dialog: visibleText(dialog()) })
  })
})

describe('Décisions — simulateur', () => {
  it('simule un achat périodique avec historique', async () => {
    await simulator()
    type('Actif 1', 'btc')
    type('Part (%) 1', '70')
    fireEvent.click(within(dialog()).getByRole('button', { name: /Ajouter un actif/ }))
    type('Actif 2', 'eth')
    type('Part (%) 2', '30')
    type('Budget par échéance (€)', '50')
    cadence('3')
    type('Simuler sur l’historique depuis (facultatif)', '2026-01-15')
    await golden('simuler_dca', await preview())
  })

  it('simule un value averaging', async () => {
    await simulator('Value averaging (VCA)')
    type('Actif', 'sol')
    type('Hausse de la valeur visée par échéance (€)', '40')
    type('Plafond par échéance (€, facultatif)', '60')
    fireEvent.click(within(dialog()).getByRole('checkbox'))
    cadence('4')
    await golden('simuler_vca', await preview())
  })

  it('simule des paliers de prise de profits', async () => {
    await simulator('Prise de profits par paliers')
    type('Actif', 'btc')
    type('Quantité concernée', '0,2')
    type('Prix de déclenchement (€) 1', '60000')
    type('Part à vendre (%) 1', '25')
    fireEvent.click(within(dialog()).getByRole('button', { name: /Ajouter un palier/ }))
    type('Prix de déclenchement (€) 2', '80000')
    type('Part à vendre (%) 2', '50')
    await golden('simuler_paliers', await preview())
  })

  it('simule un rééquilibrage', async () => {
    await simulator('Rééquilibrage')
    type('Actif 1', 'btc')
    type('Cible (%) 1', '60')
    type('Valeur actuelle (€) 1', '4000')
    fireEvent.click(within(dialog()).getByRole('button', { name: /Ajouter un actif/ }))
    type('Actif 2', 'eth')
    type('Cible (%) 2', '40')
    type('Valeur actuelle (€) 2', '1000')
    type('Apport à répartir (€, facultatif)', '500')
    type('Seuil d’écart avant d’agir (points, facultatif)', '5')
    cadence('2')
    await golden('simuler_reequilibrage', await preview())
  })

  it('dit quand l’historique ne permet pas de simuler le passé', async () => {
    routes['POST /strategies/simulate'] = ok(SIMULATE_NO_HISTORY)
    await simulator()
    type('Actif 1', 'xrp')
    type('Part (%) 1', '100')
    type('Budget par échéance (€)', '50')
    cadence('2')
    type('Simuler sur l’historique depuis (facultatif)', '2026-01-15')
    await golden('simuler_sans_historique', await preview())
  })

  it('montre l’erreur de validation du serveur', async () => {
    routes['POST /strategies/simulate'] = () => ({ status: SIMULATE_BAD_WEIGHTS.status, data: SIMULATE_BAD_WEIGHTS.body })
    await simulator()
    type('Actif 1', 'btc')
    type('Part (%) 1', '70')
    type('Budget par échéance (€)', '50')
    cadence('2')
    await golden('simuler_invalide', await preview())
  })

  it('enregistre la stratégie simulée', async () => {
    await simulator('Value averaging (VCA)')
    type('Actif', 'sol')
    type('Hausse de la valeur visée par échéance (€)', '40')
    cadence('4')
    await preview()
    type('Nom de la stratégie', 'VCA SOL')
    calls.length = 0
    fireEvent.click(button('Enregistrer la stratégie'))
    await until(() => writes().length > 0 && toasts.length > 0)
    await golden('enregistrer', { calls: writes(), toasts, open: screen.queryByRole('dialog') !== null })
  })

  it('signale un enregistrement refusé', async () => {
    routes['POST /strategies/from-template'] = failure
    await simulator('Value averaging (VCA)')
    type('Actif', 'sol')
    type('Hausse de la valeur visée par échéance (€)', '40')
    cadence('4')
    await preview()
    type('Nom de la stratégie', 'VCA SOL')
    fireEvent.click(button('Enregistrer la stratégie'))
    await until(() => screen.queryByRole('alert') !== null)
    await golden('enregistrer_refuse', { toasts, alert: screen.getByRole('alert').textContent })
  })
})
