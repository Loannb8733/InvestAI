import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import AlertsPage from '@/pages/AlertsPage'
import { http } from '@/shared/api/http'
import { CREATE_ZERO_THRESHOLD, NOW, alertsRoutes } from '@/test/alertsFixtures'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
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
const dialog = () => screen.getByRole('dialog')
const combobox = (index: number) => within(dialog()).getAllByRole('combobox')[index]
const submit = () => fireEvent.click(within(dialog()).getByRole('button', { name: /^Créer$/ }))
const opened = () => screen.queryByRole('dialog') !== null

async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/alerts/${name}.json`)
}

async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

async function form() {
  renderWithQuery(<AlertsPage />)
  await until(() => screen.queryByText('Mes alertes') !== null && calls.some((c) => c.url === '/assets'))
  calls.length = 0
  fireEvent.click(screen.getByRole('button', { name: /Nouvelle alerte/ }))
  await screen.findByRole('dialog')
}

const name = (value: string) => fireEvent.change(within(dialog()).getByLabelText("Nom de l'alerte"), { target: { value } })
const threshold = (value: string) => fireEvent.change(within(dialog()).getByLabelText('Seuil'), { target: { value } })

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  server.reset(alertsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Alertes — création', () => {
  it('ouvre le formulaire vide', async () => {
    await form()
    await golden('formulaire', { dialog: visibleText(dialog()) })
  })

  it('crée une alerte de prix sur un actif', async () => {
    await form()
    name('BTC haut')
    chooseOption(combobox(0), 'Prix supérieur à')
    chooseOption(combobox(1), 'BTC - Bitcoin')
    threshold('50000')
    chooseOption(combobox(2), 'USD')
    submit()
    await until(() => writes().length > 0 && toasts.length > 0)
    await golden('creer_prix', { calls: writes(), toasts, open: opened() })
  })

  it('crée une alerte de portefeuille sans actif', async () => {
    await form()
    name('Repli')
    chooseOption(combobox(0), 'Repli du portefeuille (drawdown) · portefeuille')
    const fields = visibleText(dialog())
    threshold('15')
    submit()
    await until(() => writes().length > 0 && toasts.length > 0)
    await golden('creer_portefeuille', { fields, calls: writes(), toasts })
  })

  it('crée une alerte au seuil automatique', async () => {
    await form()
    name('ETH rentable')
    chooseOption(combobox(0), 'Retour au break-even')
    chooseOption(combobox(1), 'ETH - Ethereum')
    const fields = visibleText(dialog())
    submit()
    await until(() => writes().length > 0 && toasts.length > 0)
    await golden('creer_auto', { fields, calls: writes(), toasts })
  })

  it('exige le nom, la condition et l’actif', async () => {
    await form()
    chooseOption(combobox(0), 'Prix supérieur à')
    threshold('1')
    submit()
    await pause(200)
    await golden('creer_incomplet', { calls: writes(), toasts, open: opened() })
  })

  it('exige le seuil', async () => {
    await form()
    name('BTC haut')
    chooseOption(combobox(0), 'Prix supérieur à')
    chooseOption(combobox(1), 'BTC - Bitcoin')
    submit()
    await pause(200)
    await golden('creer_sans_seuil', { calls: writes(), toasts, open: opened() })
  })

  it('signale une création refusée par la validation', async () => {
    routes['POST /alerts'] = () => ({ status: CREATE_ZERO_THRESHOLD.status, data: CREATE_ZERO_THRESHOLD.body })
    await form()
    name('X')
    chooseOption(combobox(0), 'Prix supérieur à')
    chooseOption(combobox(1), 'BTC - Bitcoin')
    threshold('0.001')
    submit()
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('creer_invalide', { toasts, open: opened() })
  })

  it('signale une création en échec', async () => {
    routes['POST /alerts'] = failure
    await form()
    name('BTC haut')
    chooseOption(combobox(0), 'Prix supérieur à')
    chooseOption(combobox(1), 'BTC - Bitcoin')
    threshold('50000')
    submit()
    await until(() => toasts.length > 0)
    await pause(200)
    await golden('creer_echec', { toasts, open: opened() })
  })
})
