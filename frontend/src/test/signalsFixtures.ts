import type { InternalAxiosRequestConfig } from 'axios'
import { ok, type Handler } from './fakeServer'
import ANOMALIES from './signals/anomalies.json'
import ANOMALIES_IMPACT from './signals/anomaliesImpact.json'
import BACKTEST from './signals/backtest.json'
import BACKTEST_30 from './signals/backtest30.json'
import EVENTS from './signals/events.json'
import MARKET_CYCLE from './signals/marketCycle.json'
import PLANNED_ORDERS from './signals/plannedOrders.json'
import PORTFOLIO from './signals/portfolio.json'
import PORTFOLIO_30 from './signals/portfolio30.json'
import SENTIMENT from './signals/sentiment.json'
import STRATEGY_MAP from './signals/strategyMap.json'
import TOP_ALPHA from './signals/topAlpha.json'
import TRACK_RECORD_BTC from './signals/trackRecordBtc.json'
import VALIDATE_SIGNAL from './signals/validateSignal.json'

export { default as EMPTY_PORTFOLIO } from './signals/emptyPortfolio.json'
export { default as EMPTY_TOP_ALPHA } from './signals/emptyTopAlpha.json'
export { default as EMPTY_STRATEGY_MAP } from './signals/emptyStrategyMap.json'
export { default as EMPTY_ANOMALIES_IMPACT } from './signals/emptyAnomaliesImpact.json'

export const NOW = new Date('2026-10-17T14:00:00Z')

const byHorizon =
  (week: unknown, month: unknown): Handler =>
  (config: InternalAxiosRequestConfig) =>
    ok(Number(config.params?.days) === 30 ? month : week)(config)

export function signalsRoutes(): Record<string, Handler> {
  return {
    'GET /predictions/portfolio': byHorizon(PORTFOLIO, PORTFOLIO_30),
    'GET /predictions/backtest': byHorizon(BACKTEST, BACKTEST_30),
    'GET /predictions/anomalies': ok(ANOMALIES),
    'GET /predictions/sentiment': ok(SENTIMENT),
    'GET /predictions/market-cycle': ok(MARKET_CYCLE),
    'GET /predictions/events': ok(EVENTS),
    'GET /predictions/top-alpha': ok(TOP_ALPHA),
    'GET /predictions/strategy-map': ok(STRATEGY_MAP),
    'GET /predictions/planned-orders': ok(PLANNED_ORDERS),
    'GET /predictions/validate-signal': ok(VALIDATE_SIGNAL),
    'GET /predictions/track-record/BTC': ok(TRACK_RECORD_BTC),
    'GET /smart-insights/anomalies-impact': ok(ANOMALIES_IMPACT),
  }
}
