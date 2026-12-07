import { ok, type Handler } from './fakeServer'
import METRICS from './dashboard/metrics.json'
import DCA from './planning/dca.json'
import FIRE from './planning/fire.json'
import GOALS from './planning/goals.json'
import GOAL_PROJECTION from './planning/goalProjection.json'
import MONTE_CARLO from './planning/monteCarlo.json'
import PROJECTION from './planning/projection.json'
import SCENARIOS from './planning/scenarios.json'

export { NOW } from './dashboardFixtures'
export { GOALS, SCENARIOS }

export const GOAL_ID = GOALS[0].id
const SCENARIO_IDS = SCENARIOS.map((s) => s.id)

const projection: Handler = (config) => {
  const dca = Number(config.params?.monthly_contribution ?? 0)
  const onTrack = { ...GOAL_PROJECTION, probability_on_track: 81.2, probability_label: 'Forte', alert_message: null }
  return { status: 200, data: dca >= 1000 ? onTrack : GOAL_PROJECTION }
}

export function goalsRoutes(): Record<string, Handler> {
  return {
    'GET /goals': ok(GOALS),
    [`GET /goals/${GOAL_ID}/projection`]: projection,
    [`GET /goals/${GOALS[1].id}/projection`]: ok({ ...GOAL_PROJECTION, goal_id: GOALS[1].id, alert_message: null, curve: [] }),
    'POST /goals': (config) => ({ status: 201, data: { ...GOALS[0], id: 'new-goal', ...JSON.parse(String(config.data)) } }),
    [`POST /goals/${GOAL_ID}/sync`]: ok({ ...GOALS[0], current_amount: '25100.00', progress_percent: 41.8 }),
    [`DELETE /goals/${GOAL_ID}`]: () => ({ status: 204 }),
  }
}

export function simulationsRoutes(): Record<string, Handler> {
  return {
    'GET /dashboard': ok(METRICS),
    'GET /simulations': ok(SCENARIOS),
    'POST /simulations/fire-probabilistic': ok(FIRE),
    'POST /simulations/projection': ok(PROJECTION),
    'POST /simulations/dca': ok(DCA),
    'GET /analytics/monte-carlo': ok(MONTE_CARLO),
    'POST /simulations': (config) => ({ status: 201, data: { id: 'new-scenario', results: null, description: null, created_at: '2026-10-17T12:00:00Z', ...JSON.parse(String(config.data)) } }),
    [`DELETE /simulations/${SCENARIO_IDS[3]}`]: () => ({ status: 204 }),
  }
}
