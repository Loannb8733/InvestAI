import type { InternalAxiosRequestConfig } from 'axios'
import { ok, type Handler } from './fakeServer'
import CREATED from './decisions/created.json'
import DCA_PERFORMANCE from './decisions/dcaPerformance.json'
import FROM_TEMPLATE from './decisions/fromTemplate.json'
import LEGACY_PERFORMANCE from './decisions/legacyPerformance.json'
import SIMULATE_DCA from './decisions/simulateDca.json'
import SIMULATE_PROFIT_TAKING from './decisions/simulateProfitTaking.json'
import SIMULATE_REBALANCE from './decisions/simulateRebalance.json'
import SIMULATE_VCA from './decisions/simulateVca.json'
import STRATEGIES from './decisions/strategies.json'
import PLANNED_ORDERS from './signals/plannedOrders.json'

export { default as SIMULATE_BAD_WEIGHTS } from './decisions/simulateBadWeights.json'
export { default as SIMULATE_NO_HISTORY } from './decisions/simulateNoHistory.json'
export { STRATEGIES, PLANNED_ORDERS }

export const NOW = new Date('2026-10-17T14:00:00Z')

const SIMULATIONS: Record<string, unknown> = {
  dca: SIMULATE_DCA,
  vca: SIMULATE_VCA,
  profit_taking: SIMULATE_PROFIT_TAKING,
  rebalance: SIMULATE_REBALANCE,
}

const body = (config: InternalAxiosRequestConfig) => JSON.parse(String(config.data ?? '{}'))

const echo =
  (id: string): Handler =>
  (config) => ok({ id, ...body(config) })(config)

const simulate: Handler = (config) => ok(SIMULATIONS[body(config).params?.template] ?? SIMULATE_DCA)(config)

export function decisionsRoutes(): Record<string, Handler> {
  const routes: Record<string, Handler> = {
    'GET /predictions/planned-orders': ok(PLANNED_ORDERS),
    'GET /strategies': ok(STRATEGIES),
    'GET /strategies/id6/performance': ok(DCA_PERFORMANCE),
    'GET /strategies/id24/performance': ok(LEGACY_PERFORMANCE),
    'PATCH /strategies/id21/reject': ok({ ...STRATEGIES[4], status: 'REJECTED' }),
    'DELETE /strategies/id4': () => ({ status: 204 }),
    'POST /strategies': () => ({ status: 201, data: CREATED }),
    'POST /strategies/simulate': simulate,
    'POST /strategies/from-template': () => ({ status: 201, data: FROM_TEMPLATE }),
  }
  for (const order of PLANNED_ORDERS) routes[`PATCH /predictions/planned-orders/${order.id}`] = echo(order.id)
  for (const strategy of STRATEGIES) {
    for (const action of strategy.actions) routes[`PATCH /strategies/actions/${action.id}`] = echo(action.id)
  }
  return routes
}
