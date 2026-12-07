import { ok, type Handler } from './fakeServer'
import CROWDFUNDING from './dashboard/crowdfunding.json'
import METRICS_ALL_TIME from './dashboard/metrics.json'
import METRICS_WEEK from './dashboard/metricsWeek.json'
import AUDITS from './home/audits.json'
import METRICS from './home/metrics.json'

export { default as METRICS_EMPTY } from './home/metricsEmpty.json'
export { default as CROWDFUNDING_EMPTY } from './home/crowdfundingEmpty.json'
export { NOW } from './dashboardFixtures'

const BY_DAYS: Record<number, unknown> = { 0: METRICS_ALL_TIME, 7: METRICS_WEEK }

const metrics: Handler = (config) => ({ status: 200, data: BY_DAYS[Number(config.params?.days)] ?? METRICS })

export const SECONDARY = ['GET /crowdfunding/dashboard', 'GET /crowdfunding/audits']

export function homeRoutes(): Record<string, Handler> {
  return {
    'GET /dashboard': metrics,
    'GET /crowdfunding/dashboard': ok(CROWDFUNDING),
    'GET /crowdfunding/audits': ok(AUDITS),
  }
}
