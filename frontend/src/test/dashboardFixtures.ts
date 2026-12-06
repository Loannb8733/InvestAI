import { ok, type Handler } from './fakeServer'
import BENCHMARKS from './dashboard/benchmarks.json'
import CROWDFUNDING from './dashboard/crowdfunding.json'
import DRIFT from './dashboard/drift.json'
import METRICS from './dashboard/metrics.json'
import METRICS_WEEK from './dashboard/metricsWeek.json'
import MUNITIONS from './dashboard/munitions.json'
import PLATFORMS from './dashboard/platforms.json'
import SMART_SUMMARY from './dashboard/smartSummary.json'
import TAX_SUMMARY from './dashboard/taxSummary.json'
import { PROFILE } from './identityFixtures'

export { default as METRICS_EMPTY } from './dashboard/metricsEmpty.json'
export { default as MUNITIONS_EMPTY } from './dashboard/munitionsEmpty.json'
export { METRICS }

export const NOW = new Date('2026-10-17T12:00:00Z')

const metrics: Handler = (config) => ({ status: 200, data: Number(config.params?.days) === 7 ? METRICS_WEEK : METRICS })

export const PANELS = [
  'GET /dashboard/munitions',
  'GET /smart-insights/summary',
  'GET /reports/tax/2026/summary',
  'GET /reports/rebalancing/drift',
  'GET /analytics/distribution/platforms',
  'GET /crowdfunding/dashboard',
]

export function dashboardRoutes(): Record<string, Handler> {
  return {
    'GET /dashboard': metrics,
    'GET /dashboard/benchmarks': ok(BENCHMARKS),
    'GET /dashboard/munitions': ok(MUNITIONS),
    'GET /smart-insights/summary': ok(SMART_SUMMARY),
    'GET /reports/tax/2026/summary': ok(TAX_SUMMARY),
    'GET /reports/rebalancing/drift': ok(DRIFT),
    'GET /analytics/distribution/platforms': ok(PLATFORMS),
    'GET /crowdfunding/dashboard': ok(CROWDFUNDING),
    'GET /auth/me': ok(PROFILE),
  }
}
