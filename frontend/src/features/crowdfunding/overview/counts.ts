import type { CrowdfundingDashboard } from '../types'

export const projectCount = (d: CrowdfundingDashboard) =>
  d.active_count + d.completed_count + d.delayed_count + d.defaulted_count + d.funding_count
