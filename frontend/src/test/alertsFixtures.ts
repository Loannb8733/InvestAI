import type { InternalAxiosRequestConfig } from 'axios'
import { ok, type Handler } from './fakeServer'
import { PROFILE } from './identityFixtures'
import ALERTS from './alerts/alerts.json'
import ALERTS_AFTER_CHECK from './alerts/alertsAfterCheck.json'
import CHECK from './alerts/check.json'
import CONDITIONS from './alerts/conditions.json'
import CREATE_PRICE_ABOVE from './alerts/createPriceAbove.json'
import SUMMARY from './alerts/summary.json'
import SUMMARY_AFTER_CHECK from './alerts/summaryAfterCheck.json'
import TELEGRAM_TEST_SENT from './alerts/telegramTestSent.json'

export { default as CREATE_ZERO_THRESHOLD } from './alerts/createZeroThreshold.json'
export { default as TELEGRAM_TEST_REFUSED } from './alerts/telegramTestRefused.json'
export { default as TELEGRAM_TEST_NOT_LINKED } from './alerts/telegramTestNotLinked.json'
export { ALERTS, ALERTS_AFTER_CHECK, CHECK, SUMMARY_AFTER_CHECK }

export const NOW = new Date('2026-10-17T14:00:00Z')

export const ASSET_LIST = [
  { id: 'id0', symbol: 'BTC', name: 'Bitcoin', portfolio_id: 'p1', asset_type: 'crypto', exchange: 'Binance' },
  { id: 'id2', symbol: 'ETH', name: 'Ethereum', portfolio_id: 'p1', asset_type: 'crypto', exchange: 'Binance' },
  { id: 'id4', symbol: 'SOL', name: 'Solana', portfolio_id: 'p1', asset_type: 'crypto', exchange: 'Kraken' },
]

export const TELEGRAM_PROFILE = { ...PROFILE, telegram_chat_id: '777', telegram_enabled: true }

const body = (config: InternalAxiosRequestConfig) => JSON.parse(String(config.data ?? '{}'))

const created: Handler = (config) => ({
  status: 201,
  data: { ...CREATE_PRICE_ABOVE, id: 'id99', ...body(config) },
})

export function alertsRoutes(): Record<string, Handler> {
  const routes: Record<string, Handler> = {
    'GET /alerts': ok(ALERTS),
    'GET /alerts/conditions': ok(CONDITIONS),
    'GET /alerts/summary': ok(SUMMARY),
    'GET /assets': ok(ASSET_LIST),
    'GET /auth/me': ok(PROFILE),
    'PATCH /auth/me': (config) => ({ status: 200, data: { ...PROFILE, ...body(config) } }),
    'POST /alerts': created,
    'POST /alerts/check': ok(CHECK),
    'POST /notifications/telegram/test': ok(TELEGRAM_TEST_SENT.body),
  }
  for (const alert of ALERTS) {
    routes[`PATCH /alerts/${alert.id}`] = (config) => ({ status: 200, data: { ...alert, ...body(config) } })
    routes[`DELETE /alerts/${alert.id}`] = () => ({ status: 204 })
  }
  return routes
}
