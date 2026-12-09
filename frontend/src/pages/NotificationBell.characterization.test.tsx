import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { DATED, NOW, PRIORITIES, notificationsRoutes, unreadCount } from '@/test/notificationsFixtures'
import { bell, counted, golden, listed, openHeader, panel, pause, snapshot, trigger, until } from '@/test/notificationsHarness'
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

async function openBell() {
  await openHeader(counted(calls))
  fireEvent.click(trigger())
  await until(listed(calls))
}

function pressFocused(button: HTMLElement) {
  button.focus()
  fireEvent.click(button)
}

const markButtons = () => screen.queryAllByRole('button', { name: 'Marquer comme lu' })

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = server.adapter
  server.reset(notificationsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Cloche de notifications — parcours nominaux', () => {
  it('cloche fermée : seul le compteur est demandé', async () => {
    await openHeader(counted(calls))
    await golden('ferme', snapshot(calls, toasts))
  })

  it('compteur : zéro, un, deux, plus de 99', async () => {
    const result: Record<string, unknown> = {}
    for (const count of [0, 1, 2, 150]) {
      calls.length = 0
      routes['GET /notifications/count'] = unreadCount(count)
      await openHeader(counted(calls))
      result[String(count)] = { calls: [...calls], bell: bell() }
      cleanup()
    }
    await golden('compteur', { result, toasts })
  })

  it('ouverture : liste des 20 dernières notifications', async () => {
    await openBell()
    await golden('ouverture', snapshot(calls, toasts))
  })

  it('liste vide', async () => {
    server.reset(notificationsRoutes([]))
    await openBell()
    await golden('vide', snapshot(calls, toasts))
  })

  it('dates relatives, temps figé', async () => {
    server.reset(notificationsRoutes(DATED))
    await openBell()
    await golden('dates', snapshot(calls, toasts))
  })

  it('priorités : urgente, haute, normale, basse', async () => {
    server.reset(notificationsRoutes(PRIORITIES))
    await openBell()
    await golden('priorites', { panel: panel(), marquer: markButtons().length })
  })

  it('réouverture : la liste n’est pas redemandée', async () => {
    await openBell()
    fireEvent.click(trigger())
    await until(() => panel() === null)
    fireEvent.click(trigger())
    await until(() => panel() !== null)
    await golden('reouverture', snapshot(calls, toasts))
  })

  it('horodatages figés : panneau ouvert dix minutes sans nouvelle donnée', async () => {
    await openBell()
    vi.setSystemTime(new Date(NOW.getTime() + 10 * 60000))
    await pause(300)
    await golden('horodatage_fige', { calls: [...calls], panel: panel() })
  })

  it('divergence entre le compteur et la liste', async () => {
    const result: Record<string, unknown> = {}
    const cases: Array<[string, Parameters<typeof notificationsRoutes>[0], number]> = [
      ['compteur_zero_liste_non_lue', undefined, 0],
      ['compteur_trois_liste_vide', [], 3],
    ]
    for (const [name, seed, count] of cases) {
      server.reset(notificationsRoutes(seed))
      routes['GET /notifications/count'] = unreadCount(count)
      await openBell()
      result[name] = { bell: bell(), panel: panel(), marquer: markButtons().length }
      cleanup()
    }
    await golden('divergence', result)
  })
})

describe('Cloche de notifications — actions', () => {
  it('marquer une notification comme lue', async () => {
    await openBell()
    calls.length = 0
    pressFocused(markButtons()[0])
    await until(() => calls.filter((c) => c.method === 'GET').length >= 2)
    await golden('marquer_lu', { ...snapshot(calls, toasts), focusLost: document.activeElement === document.body })
  })

  it('tout lire', async () => {
    await openBell()
    calls.length = 0
    pressFocused(screen.getByRole('button', { name: /Tout lire/ }))
    await until(() => calls.filter((c) => c.method === 'GET').length >= 2)
    await golden('tout_lire', { ...snapshot(calls, toasts), focusLost: document.activeElement === document.body })
  })

  it('cliquer sur une notification liée à une alerte', async () => {
    await openBell()
    calls.length = 0
    fireEvent.click(screen.getByText('Alerte: BTC au-dessus de 60000'))
    await pause(300)
    await golden('clic_notification', snapshot(calls, toasts))
  })

  it('double clic rapide sur « Marquer comme lu »', async () => {
    await openBell()
    calls.length = 0
    const button = markButtons()[0]
    fireEvent.click(button)
    fireEvent.click(button)
    await until(() => calls.filter((c) => c.method === 'GET').length >= 2)
    await golden('double_clic', { posts: calls.filter((c) => c.method === 'POST').length, ...snapshot(calls, toasts) })
  })
})

describe('Cloche de notifications — clavier et accessibilité', () => {
  it('ouvre, expose le panneau, ferme avec Échap et rend le focus', async () => {
    await openBell()
    const dialog = document.querySelector('[role="dialog"]')
    const opened = {
      bell: bell(),
      focus: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim(),
      dialogName: dialog?.getAttribute('aria-label') ?? dialog?.getAttribute('aria-labelledby') ?? null,
      lists: dialog?.querySelectorAll('ul, ol, [role="list"]').length,
      headings: [...(dialog?.querySelectorAll('h1, h2, h3, h4, h5, h6') ?? [])].map((h) => `${h.tagName} ${h.textContent}`),
      buttons: [...(dialog?.querySelectorAll('button') ?? [])].map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim()),
      live: document.querySelectorAll('[aria-live]').length,
    }
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    await until(() => panel() === null)
    const closed = { bell: bell(), focusOnTrigger: document.activeElement === trigger() }
    await golden('accessibilite', { opened, closed })
  })
})
