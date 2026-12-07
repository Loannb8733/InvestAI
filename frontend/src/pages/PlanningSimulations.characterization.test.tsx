import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, golden, openPlanning, pause, shown, snapshot as capture, until } from '@/test/planningHarness'
import { NOW, SCENARIOS, goalsRoutes, simulationsRoutes } from '@/test/planningFixtures'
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
const open = () => openPlanning('/goals?tab=simulations', loaded)
const snapshot = (container: HTMLElement) => capture(calls, toasts, container)

const TABS = [
  { tab: 'Projection', button: /^Projeter$/, route: 'POST /simulations/projection' },
  { tab: 'Monte Carlo', button: /Simuler \(5 000 chemins\)/, route: 'GET /analytics/monte-carlo' },
  { tab: 'DCA', button: /Simuler \(500 trajectoires\)/, route: 'POST /simulations/dca' },
] as const

function chooseTab(name: string) {
  fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(name) }))
}

async function run(button: RegExp) {
  calls.length = 0
  toasts.length = 0
  fireEvent.click(screen.getByRole('button', { name: button }))
  await until(() => toasts.length > 0)
  await pause(200)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset({ ...goalsRoutes(), ...simulationsRoutes() })
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Simulations — onglets', () => {
  it('ouvre les simulations, FIRE par défaut', async () => {
    const container = await open()
    await golden('simulations', snapshot(container))
  })

  it('passe des simulations aux objectifs et retour', async () => {
    const container = await open()
    const steps: Record<string, string[]> = {}
    for (const tab of ['Objectifs', 'Simulations']) {
      fireEvent.mouseDown(screen.getAllByRole('tab', { name: new RegExp(`^${tab}$`) })[0])
      await until(shown(tab === 'Objectifs' ? 'Nouvel objectif' : /Portefeuille actuel/))
      steps[tab] = snapshot(container).text.filter((line) => line.startsWith('Adresse'))
    }
    await golden('bascule_onglets', { steps, calls: urls() })
  })
})

describe('Simulations — calculs', () => {
  it('calcule le FIRE probabiliste', async () => {
    const container = await open()
    await run(/Simuler \(1 000 trajectoires\)/)
    await golden('fire', snapshot(container))
  })

  it('signale un FIRE en échec', async () => {
    routes['POST /simulations/fire-probabilistic'] = failure
    const container = await open()
    await run(/Simuler \(1 000 trajectoires\)/)
    await golden('fire_echec', snapshot(container))
  })

  for (const { tab, button, route } of TABS) {
    it(`calcule l’onglet ${tab}`, async () => {
      const container = await open()
      chooseTab(tab)
      await until(() => screen.queryByRole('button', { name: button }) !== null)
      const form = snapshot(container).text
      await run(button)
      await golden(`calcul_${route.split('/').pop()}`, { form, ...snapshot(container) })
    })
  }

  it('signale les calculs en échec', async () => {
    for (const { route } of TABS) routes[route] = failure
    await open()
    const failed: Record<string, unknown> = {}
    for (const { tab, button } of TABS) {
      chooseTab(tab)
      await until(() => screen.queryByRole('button', { name: button }) !== null)
      await run(button)
      failed[tab] = { calls: [...calls], toasts: [...toasts] }
    }
    await golden('calculs_echec', failed)
  })
})
