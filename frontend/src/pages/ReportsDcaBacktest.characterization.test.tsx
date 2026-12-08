import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { disabledControls, failure, golden, holdRequests, openReports, pause, shown, snapshot as capture, recordingAdapter, until } from '@/test/reportsHarness'
import { NOW, reportsRoutes } from '@/test/reportsFixtures'
import { chooseOption, reduceMotion } from '@/test/render'

vi.hoisted(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-17T12:00:00Z') }))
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
const adapter = recordingAdapter(server)
const ROUTE = 'GET /insights/backtest-dca'
const panel = () => screen.getByRole('tabpanel')
const launch = () => screen.getByRole('button', { name: /Lancer/ })
const textboxes = () => [screen.getByRole('textbox'), ...screen.getAllByRole('spinbutton')] as HTMLInputElement[]
const results = shown('Total investi')

function form() {
  const fields = [...textboxes(), screen.getByRole('combobox') as HTMLButtonElement]
  const names = fields.map((el) => el.getAttribute('aria-label') ?? el.labels?.[0]?.textContent ?? '(sans nom)')
  return { values: textboxes().map((input) => input.value), type: screen.getByRole('combobox').textContent, names, disabled: disabledControls(panel()) }
}

function result() {
  const lines = visibleText(panel())
  return lines.slice(lines.indexOf('Lancer') + 1)
}

async function open() {
  await openReports('/reports?tab=optimisations', shown('Backtest DCA'))
  fireEvent.click(screen.getByRole('button', { name: 'Backtest DCA' }))
  await until(shown('Configuration du backtest DCA'))
  calls.length = 0
}

async function run(done: () => boolean = () => calls.length > 0 && !launch().hasAttribute('disabled')) {
  calls.length = 0
  toasts.length = 0
  fireEvent.click(launch())
  await until(done)
  await pause(200)
  return { calls: [...calls], toasts: [...toasts], result: result() }
}

beforeAll(() => {
  polyfillRadixPointer()
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = adapter
  server.reset(reportsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Backtest DCA — formulaire et résultats', () => {
  it('présente le formulaire sans rien demander au serveur', async () => {
    await open()
    await pause(200)
    await golden('backtest_formulaire', { form: form(), ...capture(calls, toasts, panel()) })
  })

  it('lance le backtest, du chargement au résultat', async () => {
    await open()
    const release = holdRequests(adapter)
    fireEvent.click(launch())
    await pause(50)
    const loading = { form: form(), text: result() }
    release()
    await until(results)
    await pause(100)
    await golden('backtest', { loading, ...capture(calls, toasts, panel()) })
  })

  it('relance le même backtest', async () => {
    await open()
    await run(results)
    const again = await run()
    await golden('backtest_relance', { calls: again.calls, toasts: again.toasts })
  })

  it('efface le résultat quand un paramètre change, puis relance', async () => {
    await open()
    await run(results)
    fireEvent.change(textboxes()[0], { target: { value: 'eth' } })
    const afterSymbol = { form: form(), resultShown: results() }
    chooseOption(screen.getByRole('combobox'), 'ETF')
    fireEvent.change(textboxes()[1], { target: { value: '250' } })
    fireEvent.change(textboxes()[2], { target: { value: '2024' } })
    await pause(100)
    const edited = form()
    const rerun = await run(results)
    await golden('backtest_parametres', { afterSymbol, edited, rerun })
  })
})

describe('Backtest DCA — refus et échecs', () => {
  it('affiche l’erreur métier renvoyée par le serveur', async () => {
    await open()
    fireEvent.change(textboxes()[0], { target: { value: 'xyz' } })
    const history = await run(shown(/Pas assez d'historique/))
    fireEvent.change(textboxes()[0], { target: { value: 'BTC' } })
    fireEvent.change(textboxes()[2], { target: { value: '2030' } })
    const future = await run(shown(/Choisis une année/))
    await golden('backtest_erreur_metier', { history, future, form: form() })
  })

  it('envoie un montant vide ou nul et relaie le refus 422', async () => {
    await open()
    fireEvent.change(textboxes()[1], { target: { value: '' } })
    const emptied = form()
    const refused = await run(shown(/Indique un montant/))
    await golden('backtest_montant_invalide', { emptied, refused })
  })

  it('relaie un backtest en échec sans rien afficher', async () => {
    routes[ROUTE] = failure
    await open()
    const failed = await run(shown('Backtest impossible'))
    await pause(200)
    await golden('backtest_echec', { ...failed, form: form() })
  })
})
