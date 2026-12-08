import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { FilDArianeProvider } from '@/components/layout/FilDArianeProvider'
import { useFilCourant } from '@/components/layout/fil-ariane'
import CrowdfundingMesProjectsPage from '@/pages/CrowdfundingMesProjectsPage'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { golden, pause, selectedTab, shown, until } from '@/test/crowdfundingHarness'
import { NOW, crowdfundingRoutes } from '@/test/crowdfundingFixtures'
import { reduceMotion, renderWithQuery } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/pie', () => ({ ResponsivePie: () => <p>Camembert</p> }))
vi.mock('@nivo/bar', () => ({ ResponsiveBar: () => <p>Barres</p> }))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls } = server
const READY = { dashboard: shown(/Prochains 3 mois/), projects: shown('Bureaux Part-Dieu'), performance: shown(/^À réconcilier/) }
const tabsShown = () => screen.queryAllByRole('tab').length === 3

function Fil() {
  const fil = useFilCourant()
  return <p>{`Fil : ${(fil ?? []).map((etape) => etape.label).join(' › ')}`}</p>
}

function Where() {
  const location = useLocation()
  return <p>{`Adresse : ${location.pathname}${location.search} (${useNavigationType()})`}</p>
}

async function open(entry: string, ready = tabsShown) {
  const view = renderWithQuery(
    <MemoryRouter initialEntries={[entry]}>
      <FilDArianeProvider>
        <Routes>
          <Route path="/crowdfunding" element={<><CrowdfundingMesProjectsPage /><Fil /><Where /></>} />
        </Routes>
      </FilDArianeProvider>
    </MemoryRouter>,
  )
  await until(() => tabsShown() && ready())
  await pause(300)
  return view
}

function state() {
  return {
    tabs: screen.getAllByRole('tab').map((tab) => tab.textContent?.trim()),
    selected: selectedTab(),
    panels: screen.queryAllByRole('tabpanel').length,
    fil: screen.getByText(/^Fil :/).textContent,
    address: screen.getByText(/^Adresse :/).textContent,
    headings: screen.getAllByRole('heading').map((h) => `${h.tagName} ${h.textContent?.trim()}`),
    calls: calls.map((c) => ({ method: c.method, url: c.url, ...(c.params ? { params: c.params } : {}) })),
    toasts: [...toasts],
  }
}

async function choose(name: string, ready: () => boolean) {
  calls.length = 0
  fireEvent.mouseDown(screen.getByRole('tab', { name }))
  await until(ready)
  return state()
}

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = server.adapter
  server.reset(crowdfundingRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Crowdfunding — onglets et adresse', () => {
  it('ouvre la vue d’ensemble par défaut puis bascule d’onglet', async () => {
    await open('/crowdfunding', READY.dashboard)
    const initial = state()
    const projects = await choose('Projets', READY.projects)
    const performance = await choose('Performance', READY.performance)
    const back = await choose('Vue d\'ensemble', READY.dashboard)
    await golden('vue_onglets_bascule', { initial, projects, performance, back })
  })

  it('ouvre l’onglet demandé par l’adresse', async () => {
    const entries: Record<string, unknown> = {}
    for (const [entry, ready] of [
      ['/crowdfunding?tab=projects', READY.projects],
      ['/crowdfunding?tab=performance', READY.performance],
      ['/crowdfunding?tab=dashboard', READY.dashboard],
    ] as const) {
      calls.length = 0
      const view = await open(entry, ready)
      entries[entry] = state()
      view.unmount()
    }
    await golden('vue_onglets_adresse', entries)
  })

  it('traite les adresses inconnues ou mal formées', async () => {
    const entries: Record<string, unknown> = {}
    const odd = [
      ['/crowdfunding?tab=', READY.dashboard],
      ['/crowdfunding?tab=inconnu', tabsShown],
      ['/crowdfunding?tab=PERFORMANCE', tabsShown],
      ['/crowdfunding?tab=performance&tab=projects', READY.performance],
    ] as const
    for (const [entry, ready] of odd) {
      calls.length = 0
      const view = await open(entry, ready)
      entries[entry] = state()
      view.unmount()
    }
    await golden('vue_onglets_adresse_invalide', entries)
  })

  it('garde les autres paramètres de l’adresse en changeant d’onglet', async () => {
    await open('/crowdfunding?tab=performance&source=alerte', READY.performance)
    const initial = state()
    const projects = await choose('Projets', READY.projects)
    const back = await choose('Vue d\'ensemble', READY.dashboard)
    await golden('vue_onglets_parametres', { initial, projects, back })
  })
})
