import { expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { createQueryClient } from '@/lib/queryClient'
import { queryKeys } from '@/lib/queryKeys'
import CrowdfundingAuditLabPage from '@/pages/CrowdfundingAuditLabPage'
import CrowdfundingMesProjectsPage from '@/pages/CrowdfundingMesProjectsPage'
import { visibleText, type Call } from './fakeServer'

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
export const failure = () => ({ status: 500, data: { detail: 'boom' } })
export const shown = (text: string | RegExp) => () => screen.queryAllByText(text).length > 0

export async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/crowdfunding/${name}.json`)
}

export async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

const WITNESSES = {
  dashboard: queryKeys.crowdfunding.dashboard,
  performance: queryKeys.crowdfunding.performance,
  audits: queryKeys.crowdfunding.audits,
  calendar: queryKeys.calendar.all,
}

export const invalidated: string[] = []

function watchInvalidations(client: QueryClient) {
  invalidated.length = 0
  for (const [name, key] of Object.entries(WITNESSES)) {
    const witness = [...key, 'témoin']
    client.setQueryDefaults(witness, { gcTime: Infinity })
    client.setQueryData(witness, name)
    client.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'invalidate' && event.query.queryKey.join() === witness.join()) {
        invalidated.push(name)
        queueMicrotask(() => client.setQueryData(witness, name))
      }
    })
  }
}

export async function openCrowdfunding(entry: string, ready: () => boolean) {
  const Where = () => <p>{`Adresse : ${useLocation().pathname}${useLocation().search}`}</p>
  const client = createQueryClient(false)
  watchInvalidations(client)
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/crowdfunding" element={<><CrowdfundingMesProjectsPage /><Where /></>} />
          <Route path="/crowdfunding/audit-lab" element={<><CrowdfundingAuditLabPage /><Where /></>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await until(ready)
  return view.container
}

export function between(lines: string[], from: string, to?: string) {
  const start = lines.indexOf(from)
  expect(start, `repère absent : ${from}`).toBeGreaterThanOrEqual(0)
  const end = to === undefined ? lines.length : lines.indexOf(to, start)
  expect(end, `repère absent : ${to}`).toBeGreaterThanOrEqual(0)
  return lines.slice(start, end)
}

export function selectedTab() {
  return screen
    .getAllByRole('tab')
    .filter((tab) => tab.getAttribute('aria-selected') === 'true')
    .map((tab) => tab.textContent?.trim())
}

export function disabledControls(root: HTMLElement = document.body) {
  return [...root.querySelectorAll('button:disabled, [data-disabled]')].map(
    (el) => el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '',
  )
}

export function snapshot(calls: Call[], toasts: unknown[], container: HTMLElement) {
  return { calls: [...calls], toasts: [...toasts], text: visibleText(container), disabled: disabledControls(container) }
}
