import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { disabledControls, failure, golden, openPlanning, pause, shown, snapshot as capture, until } from '@/test/planningHarness'
import { NOW, SCENARIOS, simulationsRoutes } from '@/test/planningFixtures'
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
const urls = () => calls.map((c) => `${c.method} ${c.url}`)
const loaded = () => shown(/Portefeuille actuel/)() && shown(SCENARIOS[0].name)()
const open = (ready = loaded) => openPlanning('/goals?tab=simulations', ready)
const snapshot = (container: HTMLElement) => capture(calls, toasts, container)

const RUNS = [
  { tab: 'FIRE', button: /Simuler \(1 000 trajectoires\)/ },
  { tab: 'Projection', button: /^Projeter$/ },
  { tab: 'Monte Carlo', button: /Simuler \(5 000 chemins\)/ },
  { tab: 'DCA', button: /Simuler \(500 trajectoires\)/ },
] as const

function scenarioBox(name: string) {
  return screen.getByRole('checkbox', { name: `Comparer « ${name} »` })
}

async function saveAs(name: string) {
  fireEvent.click(screen.getByRole('button', { name: /Sauvegarder ce scénario/ }))
  const dialog = await screen.findByRole('dialog')
  const shownDialog = visibleText(dialog)
  fireEvent.change(within(dialog).getByLabelText('Nom du scénario'), { target: { value: name } })
  calls.length = 0
  toasts.length = 0
  fireEvent.click(within(dialog).getByRole('button', { name: /^Enregistrer$/ }))
  await until(() => toasts.length > 0 && urls().includes('GET /simulations'))
  return { dialog: shownDialog, calls: [...calls], toasts: [...toasts] }
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(simulationsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Scénarios — sauvegarde', () => {
  it('enregistre un scénario par onglet après le calcul', async () => {
    await open()
    const saved: Record<string, unknown> = {}
    for (const { tab, button } of RUNS) {
      fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(tab) }))
      await until(() => screen.queryByRole('button', { name: button }) !== null)
      const before = disabledControls()
      toasts.length = 0
      fireEvent.click(screen.getByRole('button', { name: button }))
      await until(() => toasts.length > 0)
      saved[tab] = { before, ...(await saveAs(`Scénario ${tab}`)) }
    }
    await golden('sauvegarde_scenarios', saved)
  }, 30_000)

  it('relaie un enregistrement refusé', async () => {
    routes['POST /simulations'] = failure
    await open()
    fireEvent.click(screen.getByRole('button', { name: RUNS[0].button }))
    await until(() => toasts.length > 0)
    fireEvent.click(screen.getByRole('button', { name: /Sauvegarder ce scénario/ }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Nom du scénario'), { target: { value: 'Refusé' } })
    calls.length = 0
    toasts.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: /^Enregistrer$/ }))
    await until(() => toasts.length > 0)
    await pause(300)
    await golden('sauvegarde_refusee', { calls, toasts, dialogOpen: screen.queryByRole('dialog') !== null })
  })
})

describe('Scénarios — liste', () => {
  it('compare deux scénarios FIRE', async () => {
    const container = await open()
    fireEvent.click(scenarioBox(SCENARIOS[0].name))
    await pause(50)
    const oneSelected = { text: visibleText(container).filter((l) => l.startsWith('Sélectionnez')), disabled: disabledControls(container) }
    fireEvent.click(scenarioBox(SCENARIOS[1].name))
    await until(shown('Comparaison de scénarios'))
    const table = screen.getByRole('table')
    await golden('comparaison', { oneSelected, table: visibleText(table), disabled: disabledControls(container) })
  })

  it('compare deux scénarios d’un autre type', async () => {
    routes['GET /simulations'] = () => ({
      status: 200,
      data: [SCENARIOS[2], { ...SCENARIOS[2], id: 'mc-2', name: 'Crypto deux ans', parameters: { ...SCENARIOS[2].parameters, inputs: { ...SCENARIOS[2].parameters.inputs, horizon: 730 } } }, SCENARIOS[3], { ...SCENARIOS[3], id: 'dca-2', name: 'DCA trimestriel', parameters: { ...SCENARIOS[3].parameters, inputs: { ...SCENARIOS[3].parameters.inputs, frequency: 'quarterly', duration_months: 1 } } }],
    })
    await open(() => shown(/Portefeuille actuel/)() && shown(SCENARIOS[2].name)())
    const tables: Record<string, string[]> = {}
    for (const [a, b] of [[SCENARIOS[2].name, 'Crypto deux ans'], [SCENARIOS[3].name, 'DCA trimestriel']]) {
      fireEvent.click(scenarioBox(a))
      fireEvent.click(scenarioBox(b))
      await until(shown('Comparaison de scénarios'))
      tables[a] = visibleText(screen.getByRole('table'))
      fireEvent.click(scenarioBox(a))
      fireEvent.click(scenarioBox(b))
      await pause(50)
    }
    await golden('comparaison_autres_types', tables)
  })

  it('supprime un scénario après confirmation', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: `Supprimer « ${SCENARIOS[3].name} »` }))
    const dialog = await screen.findByRole('alertdialog')
    const confirm = visibleText(dialog)
    calls.length = 0
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
    await until(() => toasts.length > 0 && urls().includes('GET /simulations'))
    await golden('suppression_scenario', { confirm, calls, toasts })
  })

  it('signale des scénarios indisponibles', async () => {
    routes['GET /simulations'] = failure
    const container = await open(shown('Impossible de charger les scénarios'))
    await pause(300)
    await golden('scenarios_indisponibles', snapshot(container))
  })

  it('accueille une liste vide', async () => {
    routes['GET /simulations'] = () => ({ status: 200, data: [] })
    const container = await open(shown(/Aucun scénario enregistré/))
    await golden('aucun_scenario', snapshot(container))
  })
})
