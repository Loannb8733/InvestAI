import { expect } from 'vitest'
import { screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import StrategyPage from '@/pages/StrategyPage'
import { visibleText, type Call } from './fakeServer'
import { renderWithQuery } from './render'

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
export const failure = () => ({ status: 500, data: { detail: 'boom' } })
export const shown = (text: string | RegExp) => () => screen.queryByText(text) !== null

export async function golden(name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`../__golden__/planning/${name}.json`)
}

export async function until(predicate: () => boolean) {
  for (let i = 0; i < 500 && !predicate(); i += 1) await pause(10)
  expect(predicate()).toBe(true)
  await pause(100)
}

export async function openPlanning(entry: string, ready: () => boolean) {
  const Where = () => <p>{`Adresse : ${useLocation().pathname}${useLocation().search}`}</p>
  const view = renderWithQuery(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route
          path="/goals"
          element={
            <>
              <StrategyPage />
              <Where />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
  await until(ready)
  return view.container
}

export function disabledControls(root: HTMLElement = document.body) {
  return [...root.querySelectorAll('button:disabled, [data-disabled]')].map(
    (el) => el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '',
  )
}

export function snapshot(calls: Call[], toasts: unknown[], container: HTMLElement) {
  return { calls: [...calls], toasts: [...toasts], text: visibleText(container), disabled: disabledControls(container) }
}
