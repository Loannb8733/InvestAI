import { expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router'
import { AxiosError, type AxiosAdapter } from 'axios'
import Header from '@/components/layout/Header'
import { FilDArianeProvider } from '@/components/layout/FilDArianeProvider'
import { queryClient } from '@/lib/queryClient'
import { http } from '@/shared/api/http'
import { visibleText, type Call } from './fakeServer'

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
export const failure = () => ({ status: 500, data: { detail: 'boom' } })
export const listed = (calls: Call[]) => () => calls.some((c) => c.url === '/notifications')
export const counted = (calls: Call[], times = 1) => () => calls.filter((c) => c.url === '/notifications/count').length >= times

export async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/notifications/${name}.json`)
}

export async function until(predicate: () => boolean, settle = 100) {
  for (let i = 0; i < 1000 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(settle)
}

export function renderHeader() {
  queryClient.clear()
  const Where = () => <p>{`Adresse : ${useLocation().pathname}`}</p>
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <FilDArianeProvider>
          <Header />
          <Where />
        </FilDArianeProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

export async function openHeader(ready: () => boolean) {
  const view = renderHeader()
  await until(ready)
  return view
}

export const trigger = () => screen.getByRole('button', { name: /^Notifications/ })

export function bell() {
  const button = trigger()
  return { label: button.getAttribute('aria-label'), badge: button.textContent, expanded: button.getAttribute('aria-expanded') }
}

export function panel() {
  const dialog = document.querySelector('[role="dialog"]')
  return dialog ? visibleText(dialog) : null
}

function address() {
  return screen.getByText(/^Adresse : /).textContent
}

export function snapshot(calls: Call[], toasts: unknown[]) {
  return { calls: [...calls], toasts: [...toasts], bell: bell(), panel: panel(), address: address() }
}

export function timingOut(adapter: AxiosAdapter, calls: Call[], url: string): AxiosAdapter {
  return async (config) => {
    if (config.url !== url) return adapter(config)
    calls.push({ method: (config.method ?? 'get').toUpperCase(), url, ...(config.params ? { params: config.params } : {}), timeout: config.timeout })
    throw new AxiosError(`timeout of ${config.timeout}ms exceeded`, 'ECONNABORTED', config)
  }
}

export function holdRequests(adapter: AxiosAdapter, url: string) {
  let release = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  http.defaults.adapter = async (config) => {
    if (config.url === url) await gate
    return adapter(config)
  }
  return release
}

export function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state })
  document.dispatchEvent(new Event('visibilitychange'))
}
