import { expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import type { AxiosAdapter } from 'axios'
import { queryKeys } from '@/lib/queryKeys'
import ReportsPage from '@/pages/ReportsPage'
import { http } from '@/shared/api/http'
import { visibleText, type Call } from './fakeServer'
import { renderWithQuery } from './render'

export type Download = { file: string; type: string }

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
export const failure = () => ({ status: 500, data: { detail: 'boom' } })
export const shown = (text: string | RegExp) => () => screen.queryAllByText(text).length > 0

export async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/reports/${name}.json`)
}

export async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

export async function openReports(entry: string, ready: () => boolean, withDrift = false) {
  const Where = () => <p>{`Adresse : ${useLocation().pathname}${useLocation().search}`}</p>
  const Drift = () => {
    useQuery({ queryKey: queryKeys.reports.rebalancingDrift, queryFn: async () => (await http.get('/reports/rebalancing/drift')).data })
    return null
  }
  const view = renderWithQuery(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route
          path="/reports"
          element={
            <>
              <ReportsPage />
              <Where />
              {withDrift && <Drift />}
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
  await until(ready)
  return view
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

export function recordingAdapter(server: { calls: Call[]; adapter: AxiosAdapter }): AxiosAdapter {
  return (config) => {
    const index = server.calls.length
    const pending = server.adapter(config)
    Object.assign(server.calls[index], { ...(config.responseType ? { responseType: config.responseType } : {}), timeout: config.timeout })
    return pending
  }
}

export function holdRequests(adapter: AxiosAdapter) {
  let release = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  http.defaults.adapter = async (config) => {
    await gate
    return adapter(config)
  }
  return () => {
    http.defaults.adapter = adapter
    release()
  }
}

export function captureDownloads(downloads: Download[]) {
  const types: string[] = []
  vi.spyOn(window.URL, 'createObjectURL').mockImplementation((blob) => {
    types.push(blob instanceof Blob ? blob.type : `pas un Blob (${typeof blob})`)
    return 'blob:faux'
  })
  vi.spyOn(window.URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push({ file: this.download, type: types.shift() ?? '' })
  })
}
