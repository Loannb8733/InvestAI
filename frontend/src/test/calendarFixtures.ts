import type { InternalAxiosRequestConfig } from 'axios'
import { ok, type Handler } from './fakeServer'
import COMPLETE_RECURRING from './calendar/completeRecurring.json'
import CREATE_DIVIDEND from './calendar/createDividend.json'
import EVENT_TYPES from './calendar/eventTypes.json'
import EVENTS from './calendar/events.json'
import EVENTS_INCOME from './calendar/eventsIncome.json'
import EVENTS_RENT_AFTER_COMPLETE from './calendar/eventsRentAfterComplete.json'
import MARKET_EVENTS from './calendar/marketEvents.json'
import PASSIVE_INCOME from './calendar/passiveIncome.json'
import PATCH from './calendar/patch.json'
import SEED_TAX from './calendar/seedTax.json'
import SUMMARY from './calendar/summary.json'
import UPCOMING from './calendar/upcoming.json'

export { default as CREATE_EMPTY_TITLE } from './calendar/createEmptyTitle.json'
export { default as PASSIVE_INCOME_EMPTY } from './calendar/passiveIncomeEmpty.json'
export { default as SEED_TAX_AGAIN } from './calendar/seedTaxAgain.json'
export { default as SUMMARY_EMPTY } from './calendar/summaryEmpty.json'
export { EVENTS, PATCH }

export const NOW = new Date('2026-10-17T12:00:00Z')

const body = (config: InternalAxiosRequestConfig) => JSON.parse(String(config.data ?? '{}'))

const [COMPLETED_RENT] = EVENTS_RENT_AFTER_COMPLETE
export const EVENTS_WITH_COMPLETED = EVENTS.map((event) => (event.id === COMPLETED_RENT.id ? COMPLETED_RENT : event))

const listed: Handler = (config) => {
  if (config.params?.income_only) return { status: 200, data: EVENTS_INCOME }
  return { status: 200, data: config.params?.show_completed ? EVENTS_WITH_COMPLETED : EVENTS }
}

export function calendarRoutes(): Record<string, Handler> {
  const routes: Record<string, Handler> = {
    'GET /calendar': listed,
    'GET /calendar/event-types': ok(EVENT_TYPES),
    'GET /calendar/upcoming': ok(UPCOMING),
    'GET /calendar/summary': ok(SUMMARY),
    'GET /calendar/passive-income': ok(PASSIVE_INCOME),
    'GET /predictions/events': ok(MARKET_EVENTS),
    'POST /calendar': (config) => ({ status: 201, data: { ...CREATE_DIVIDEND, id: 'id99', ...body(config) } }),
    'POST /calendar/seed-tax-events': ok(SEED_TAX),
  }
  for (const event of EVENTS) {
    routes[`PATCH /calendar/${event.id}`] = (config) => ({ status: 200, data: { ...event, ...body(config) } })
    routes[`POST /calendar/${event.id}/complete`] = () => ({
      status: 200,
      data: event.id === COMPLETE_RECURRING.id ? COMPLETE_RECURRING : { ...event, is_completed: true, completed_at: NOW.toISOString() },
    })
    routes[`DELETE /calendar/${event.id}`] = () => ({ status: 204 })
  }
  return routes
}
