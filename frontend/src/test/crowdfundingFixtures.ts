import { ok, type Handler } from './fakeServer'
import AUDITS from './crowdfunding/audits.json'
import CASHFLOW from './crowdfunding/cashflow.json'
import DASHBOARD from './crowdfunding/dashboard.json'
import PERFORMANCE from './crowdfunding/performance.json'
import PROJECTS from './crowdfunding/projects.json'
import TAX_REPORT_CURRENT from './crowdfunding/taxReportCurrent.json'

export { NOW } from './dashboardFixtures'
export { AUDITS, DASHBOARD, PERFORMANCE, PROJECTS }

export function crowdfundingRoutes(): Record<string, Handler> {
  return {
    'GET /crowdfunding': ok(PROJECTS),
    'GET /crowdfunding/dashboard': ok(DASHBOARD),
    'GET /crowdfunding/performance': ok(PERFORMANCE),
    'GET /crowdfunding/cashflow-schedule': ok(CASHFLOW),
    'GET /crowdfunding/tax-report': ok(TAX_REPORT_CURRENT),
    'GET /crowdfunding/audits': ok(AUDITS),
  }
}
