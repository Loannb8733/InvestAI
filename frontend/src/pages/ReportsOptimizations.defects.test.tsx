import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { focusManager } from '@tanstack/react-query'
import type { AxiosAdapter } from 'axios'
import { http } from '@/shared/api/http'
import { createFakeServer, ok, polyfillRadixPointer, visibleText } from '@/test/fakeServer'
import { resetAuth, SIGNED_IN_USER } from '@/test/identityFixtures'
import { failure, openReports, pause, shown, until } from '@/test/reportsHarness'
import { EMPTY_FEES, NOW, PARTIAL_GAINS, SMALL_PORTFOLIO, reportsRoutes } from '@/test/reportsFixtures'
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
const text = () => visibleText(screen.getByRole('tabpanel')).join(' ')
const RETRY = 'Le serveur n’a pas répondu. Réessaie dans un instant.'
const HARVEST = /^(Moins-values|Fiscalité TLH)$/

const SECTIONS = [
  { tab: /^Frais$/, route: 'GET /insights/fees', ready: 'Total des frais', title: 'Impossible de charger tes frais', fake: 'Aucun frais enregistré' },
  { tab: HARVEST, route: 'GET /insights/tax-loss-harvesting', ready: 'Moins-values totales', title: 'Impossible de charger tes moins-values', fake: 'plus-value' },
  { tab: /^Revenus passifs$/, route: 'GET /insights/passive-income', ready: 'Total revenus passifs', title: 'Impossible de charger tes revenus passifs', fake: 'Aucun revenu passif enregistré' },
] as const

function holdSummary() {
  let release = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const held: AxiosAdapter = async (config) => {
    if (config.url?.endsWith('/summary')) await gate
    return server.adapter(config)
  }
  http.defaults.adapter = held
  return release
}

async function refetchStale(route: string) {
  const before = calls.filter((c) => `${c.method} ${c.url}` === route).length
  routes[route] = failure
  vi.setSystemTime(new Date(NOW.getTime() + 10 * 60_000))
  focusManager.setFocused(false)
  focusManager.setFocused(true)
  await until(() => calls.filter((c) => `${c.method} ${c.url}` === route).length > before)
  await pause(300)
  focusManager.setFocused(undefined)
}

async function openSection(tab: RegExp, ready: () => boolean) {
  await openReports('/reports?tab=optimisations', shown('Backtest DCA'))
  fireEvent.click(screen.getByRole('button', { name: tab }))
  await until(ready)
  await pause(200)
}

beforeAll(() => {
  polyfillRadixPointer()
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  http.defaults.adapter = server.adapter
  server.reset(reportsRoutes())
  toasts.length = 0
  reduceMotion()
  resetAuth({ isAuthenticated: true, accessToken: 'access-1', user: SIGNED_IN_USER })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Optimisations — un échec est un échec, dit une seule fois', () => {
  for (const { tab, route, ready, title, fake } of SECTIONS) {
    it(`${title} : état d’erreur sans notification, puis Réessayer`, async () => {
      routes[route] = failure
      await openSection(tab, shown(title))
      expect(toasts).toEqual([])
      expect(screen.getByRole('alert')).toHaveTextContent(RETRY)
      expect(text()).not.toContain(fake)
      routes[route] = reportsRoutes()[route]
      fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
      await until(shown(ready))
    })

    it(`${title} : un rafraîchissement en échec garde les données affichées`, async () => {
      await openSection(tab, shown(ready))
      await refetchStale(route)
      expect(text()).toContain(ready)
      expect(text()).not.toContain(title)
    })
  }
})

describe('Optimisations — frais', () => {
  it('signale les frais restés dans une autre devise', async () => {
    await openSection(/^Frais$/, shown('Total des frais'))
    expect(text()).toContain('Dont 2 frais dans une autre devise, comptés sans conversion : total approximatif.')
  })

  it('garde le coût sur 10 ans quand les frais dépassent le rendement supposé', async () => {
    routes['GET /dashboard'] = ok(SMALL_PORTFOLIO)
    await openSection(/^Frais$/, shown('Frais annualisés'))
    expect(text()).toContain('Coût composé sur 10 ans')
    expect(text()).toMatch(/≈ \d[\d ]*,\d{2} €/)
    expect(text()).toContain('Tes frais dépassent le rendement supposé de 5 %/an : ils réduisent ton capital.')
  })

  it('n’alerte pas quand les frais égalent exactement le rendement supposé', async () => {
    routes['GET /insights/fees'] = ok({ ...EMPTY_FEES, total_fees: 300, nb_transactions_with_fees: 3, avg_monthly_fee: 25, by_month: { '2026-10': 300 } })
    routes['GET /dashboard'] = ok({ ...SMALL_PORTFOLIO, total_value: 6000 })
    await openSection(/^Frais$/, shown('Frais annualisés'))
    expect(text()).toContain('5,00 % du portefeuille')
    expect(text()).not.toContain('Tes frais dépassent')
  })

  it('parle français : taux, axes et mois en fr-FR, sans jargon', async () => {
    await openSection(/^Frais$/, shown('Total des frais'))
    expect(text()).toMatch(/\d,\d{2} % du portefeuille/)
    expect(text()).toContain('axe 1 000 €')
    expect(text()).toContain('nov. 2025')
    expect(text()).not.toMatch(/\d{4}-\d{2}|\d\.\d+ ?%|exchange|EUR/)
  })
})

describe('Optimisations — moins-values', () => {
  it('applique le taux forfaitaire de l’année et non 30 %', async () => {
    routes['GET /reports/tax/2026/summary'] = ok(PARTIAL_GAINS)
    await openSection(HARVEST, shown('Opportunités crypto'))
    expect(text()).toContain('392,50 €')
    expect(text()).toContain('47,10 €')
    expect(text()).toContain('31,4 %')
    expect(text()).not.toMatch(/30 ?%/)
  })

  it('traduit le jargon et tutoie', async () => {
    routes['GET /reports/tax/2026/summary'] = ok(PARTIAL_GAINS)
    await openSection(HARVEST, shown('Opportunités crypto'))
    expect(screen.getByRole('heading', { name: 'Réaliser des moins-values pour réduire ton impôt' })).toBeInTheDocument()
    expect(text()).toContain('rachat immédiat')
    expect(text()).toContain('Économie d’impôt')
    expect(text()).not.toMatch(/Tax-Loss|TLH|wash-sale|\bPRU\b|\bPV\b|\bMV\b|Flat [Tt]ax|\bvs\b|Eco\.|Economie|\bvous\b|\bvotre\b|\bvos\b|Consultez/i)
    const lines = visibleText(screen.getByRole('tabpanel'))
    for (const raw of ['crypto', 'etf', 'stock']) expect(lines).not.toContain(raw)
    for (const label of ['Crypto', 'ETF', 'Action']) expect(lines).toContain(label)
  })

  it('attend la synthèse fiscale au lieu d’annoncer le taux de repli', async () => {
    await openReports('/reports?tab=optimisations', shown('Backtest DCA'))
    const release = holdSummary()
    fireEvent.click(screen.getByRole('button', { name: HARVEST }))
    await until(() => calls.some((c) => c.url === '/insights/tax-loss-harvesting'))
    await pause(300)
    const waiting = text()
    release()
    await until(shown('Opportunités crypto'))
    for (const seen of [waiting, text()]) expect(seen).not.toMatch(/indisponible|30 %/)
  })

  it('annonce proprement le taux de repli sans synthèse fiscale', async () => {
    routes['GET /reports/tax/2026/summary'] = failure
    await openSection(HARVEST, shown('Opportunités crypto'))
    expect(text()).toContain('Estimation au taux de 30 % (taux 2026 indisponible). Économie plafonnée selon le régime fiscal français.')
    expect(text()).not.toContain('Base :')
  })

  it('dit juste sur la vente d’une crypto contre une autre', async () => {
    await openSection(HARVEST, shown('Opportunités crypto'))
    expect(text()).toContain('stablecoins compris')
    expect(text()).not.toContain('contre un stablecoin')
  })

  it('écrit les pourcentages en fr-FR', async () => {
    await openSection(HARVEST, shown('Opportunités crypto'))
    expect(text()).toMatch(/-27,8 %/)
    expect(text()).not.toMatch(/\d\.\d+ ?%/)
  })
})

describe('Optimisations — revenus passifs', () => {
  it('traduit les types de revenus et les mois', async () => {
    await openSection(/^Revenus passifs$/, shown('Total revenus passifs'))
    expect(text()).not.toMatch(/Reward|\d{4}-\d{2}|EUR/)
    expect(text()).toContain('Récompenses de staking')
  })
})
