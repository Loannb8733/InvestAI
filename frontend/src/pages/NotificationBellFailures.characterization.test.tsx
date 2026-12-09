import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import type { AxiosAdapter } from 'axios'
import { http } from '@/shared/api/http'
import { useAuthStore } from '@/stores/authStore'
import { createFakeServer, polyfillRadixPointer, type Reply } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { NOW, notificationsRoutes, uuid } from '@/test/notificationsFixtures'
import {
  counted,
  failure,
  golden,
  holdRequests,
  listed,
  openHeader,
  panel,
  pause,
  renderHeader,
  setVisibility,
  snapshot,
  timingOut,
  trigger,
  until,
} from '@/test/notificationsHarness'
import { reduceMotion } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const LIST = '/notifications'
const COUNT = '/notifications/count'
const expired = (): Reply => ({ status: 401, data: { detail: 'Not authenticated' } })
const hits = (url: string) => calls.filter((c) => c.url === url).length
const session = () => ({ isAuthenticated: useAuthStore.getState().isAuthenticated })

const loggedOut = () => calls.some((c) => c.url === '/auth/logout') && !useAuthStore.getState().isAuthenticated

async function openWithRetry() {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: NOW })
  renderHeader()
  for (let i = 0; i < 100 && hits(COUNT) < 2; i += 1) await vi.advanceTimersByTimeAsync(100)
  await vi.advanceTimersByTimeAsync(500)
  vi.useRealTimers()
}

function use(adapter: AxiosAdapter) {
  http.defaults.adapter = adapter
}

async function openBell() {
  await openHeader(counted(calls))
  fireEvent.click(trigger())
  await until(listed(calls))
}

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  use(server.adapter)
  server.reset(notificationsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', refreshToken: 'refresh-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  use(server.adapter)
  setVisibility('visible')
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Cloche de notifications — chargement et échecs de la liste', () => {
  it('pendant le chargement de la liste', async () => {
    const release = holdRequests(server.adapter, LIST)
    await openHeader(counted(calls))
    fireEvent.click(trigger())
    await until(() => panel() !== null, 300)
    const loading = snapshot(calls, toasts)
    release()
    await until(() => screen.queryAllByText('Rapport prêt').length > 0)
    await golden('chargement', { loading, loaded: snapshot(calls, toasts) })
  })

  it('erreur serveur et délai dépassé sur la liste', async () => {
    const result: Record<string, unknown> = {}
    for (const name of ['serveur', 'delai']) {
      server.reset(notificationsRoutes())
      toasts.length = 0
      if (name === 'serveur') routes[`GET ${LIST}`] = failure
      else use(timingOut(server.adapter, calls, LIST))
      await openBell()
      await until(() => hits(LIST) >= 2, 300)
      result[name] = snapshot(calls, toasts)
      use(server.adapter)
      cleanup()
    }
    await golden('liste_echecs', result)
  })

  it('session expirée sur la liste', async () => {
    routes[`GET ${LIST}`] = expired
    routes['POST /auth/refresh'] = expired
    await openHeader(counted(calls))
    fireEvent.click(trigger())
    await until(loggedOut)
    await golden('liste_401', { ...snapshot(calls, toasts), session: session() })
  })
})

describe('Cloche de notifications — échecs du compteur', () => {
  it('erreur serveur sur le compteur', async () => {
    routes[`GET ${COUNT}`] = failure
    await openWithRetry()
    await golden('compteur_serveur', snapshot(calls, toasts))
  })

  it('délai dépassé sur le compteur', async () => {
    use(timingOut(server.adapter, calls, COUNT))
    await openWithRetry()
    await golden('compteur_delai', snapshot(calls, toasts))
  })

  it('session expirée sur le compteur', async () => {
    routes[`GET ${COUNT}`] = expired
    routes['POST /auth/refresh'] = expired
    await openHeader(loggedOut)
    await golden('compteur_401', { ...snapshot(calls, toasts), session: session() })
  })
})

describe('Cloche de notifications — échecs des actions', () => {
  it('marquer lu et tout lire refusés', async () => {
    const cases: Record<string, [string, Reply, () => HTMLElement]> = {
      lu_introuvable: [`POST /notifications/${uuid(1)}/read`, { status: 404, data: { detail: 'Notification non trouvée' } }, () => screen.getAllByRole('button', { name: 'Marquer comme lu' })[0]],
      lu_serveur: [`POST /notifications/${uuid(1)}/read`, failure(), () => screen.getAllByRole('button', { name: 'Marquer comme lu' })[0]],
      tout_lire_serveur: ['POST /notifications/read-all', failure(), () => screen.getByRole('button', { name: /Tout lire/ })],
    }
    const result: Record<string, unknown> = {}
    for (const [name, [route, reply, target]] of Object.entries(cases)) {
      server.reset(notificationsRoutes())
      routes[route] = () => reply
      await openBell()
      calls.length = 0
      toasts.length = 0
      fireEvent.click(target())
      await until(() => calls.length > 0, 500)
      result[name] = snapshot(calls, toasts)
      cleanup()
    }
    await golden('actions_echecs', result)
  })
})

describe('Cloche de notifications — rafraîchissement', () => {
  it('interroge le compteur chaque minute, sauf page masquée', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: NOW })
    await openHeader(counted(calls))
    const timeline: Record<string, number> = { initial: hits(COUNT) }
    const tick = async (label: string) => {
      vi.advanceTimersByTime(60000)
      await pause(200)
      timeline[label] = hits(COUNT)
    }
    await tick('apres_1_minute')
    await tick('apres_2_minutes')
    setVisibility('hidden')
    await pause(100)
    timeline.masquee = hits(COUNT)
    await tick('masquee_apres_1_minute')
    setVisibility('visible')
    await pause(200)
    timeline.revenue = hits(COUNT)
    await tick('revenue_apres_1_minute')
    fireEvent.click(trigger())
    await until(listed(calls))
    await tick('ouverte_apres_1_minute')
    await golden('rafraichissement', { timeline, lists: hits(LIST), panel: panel(), toasts })
  })
})
