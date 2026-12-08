import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, openReports, pause, shown, until } from '@/test/reportsHarness'
import { NOW, reportsRoutes } from '@/test/reportsFixtures'
import { reduceMotion } from '@/test/render'

const toasts = vi.hoisted(() => [] as Array<Record<string, unknown>>)

vi.mock('@nivo/bar', () => import('@/test/reportsCharts'))
vi.mock('@nivo/line', () => import('@/test/reportsCharts'))
vi.mock('@/hooks/use-toast', () => {
  const toast = (props: Record<string, unknown>) => {
    toasts.push(props)
  }
  return { toast, useToast: () => ({ toast }) }
})

const server = createFakeServer()
const { calls, routes } = server
const ROUTE = 'GET /insights/backtest-dca'
const RETRY = 'Le serveur n’a pas répondu. Réessaie dans un instant.'
const text = () => visibleText(screen.getByRole('tabpanel')).join(' ')
const launch = () => screen.getByRole('button', { name: /Lancer/ })
const asked = () => calls.filter((c) => `${c.method} ${c.url}` === ROUTE)
const field = (name: string | RegExp) => screen.getByLabelText(name) as HTMLInputElement
const results = shown('Total investi')

async function open() {
  await openReports('/reports?tab=optimisations', shown('Backtest DCA'))
  fireEvent.click(screen.getByRole('button', { name: 'Backtest DCA' }))
  await until(shown('Configuration du backtest DCA'))
  calls.length = 0
}

async function run(done: () => boolean) {
  fireEvent.click(launch())
  await until(done)
  await pause(200)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(reportsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Backtest DCA — échecs visibles, dits une fois', () => {
  it('affiche un backtest en échec dans la section, sans notification', async () => {
    routes[ROUTE] = failure
    await open()
    await run(shown('Backtest impossible'))
    expect(toasts).toEqual([])
    expect(screen.getByRole('alert')).toHaveTextContent(RETRY)
  })

  it('affiche le détail d’un refus du serveur', async () => {
    const msg = 'Le montant mensuel ne peut pas dépasser 100 000'
    routes[ROUTE] = () => ({ status: 422, data: { detail: [{ type: 'less_than_equal', loc: ['query', 'monthly_amount'], msg }] } })
    await open()
    await run(shown('Backtest impossible'))
    expect(toasts).toEqual([])
    expect(screen.getByRole('alert')).toHaveTextContent(msg)
    expect(text()).not.toContain('Données invalides')
  })
})

describe('Backtest DCA — saisie validée avant l’envoi', () => {
  it('refuse un montant vide sans rien envoyer', async () => {
    await open()
    fireEvent.change(field(/Montant par mois/), { target: { value: '' } })
    fireEvent.click(launch())
    await pause(200)
    expect(asked()).toEqual([])
    expect(launch()).toBeDisabled()
    expect(text()).toContain('Indique un montant mensuel d’au moins 1 €.')
  })

  it('ne propose que les années couvertes par l’historique', async () => {
    await open()
    expect(field('Depuis').min).toBe('2021')
    expect(field('Depuis').max).toBe('2026')
    for (const year of ['2030', '2019']) {
      fireEvent.change(field('Depuis'), { target: { value: year } })
      fireEvent.click(launch())
      await pause(100)
      expect(asked()).toEqual([])
      expect(text()).toContain('Choisis une année entre 2021 et 2026 : l’historique couvre les 5 dernières années.')
    }
  })

  it('dit depuis quand le backtest est réellement calculé', async () => {
    await open()
    expect(field('Depuis').value).toBe('2022')
    await run(results)
    expect(text()).not.toContain('Calculé depuis')
    fireEvent.change(field('Depuis'), { target: { value: '2021' } })
    await run(results)
    expect(text()).toContain('Calculé depuis octobre 2021')
  })
})

describe('Backtest DCA — formulaire et résultats lisibles', () => {
  it('nomme chaque champ', async () => {
    await open()
    expect(field('Symbole').value).toBe('BTC')
    expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('Crypto')
    expect(field('Montant par mois (€)').value).toBe('100')
    expect(field('Depuis')).toBeInTheDocument()
  })

  it('tutoie et parle fr-FR, sans EUR en dur', async () => {
    await open()
    await run(results)
    expect(text()).toContain('Simule')
    expect(text()).toMatch(/[+-]\d+,\d{2} %/)
    expect(text()).toContain('axe 12 000 €')
    expect(text()).toContain('janv. 2022')
    expect(text()).toContain('Évolution')
    expect(text()).not.toMatch(/Simulez|\bvs\b|EUR|\d{4}-\d{2}|\d\.\d+ ?%|Evolution/)
  })
})
