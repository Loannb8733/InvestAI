import { fireEvent } from '@testing-library/react'
import { AxiosError, type AxiosAdapter } from 'axios'
import type { Call } from '../fakeServer'

const named = (value: FormDataEntryValue) => (value instanceof File ? value.name : value)

export function pdf(name: string, megabytes = 1.2, type = 'application/pdf') {
  const file = new File(['%PDF-1.4'], name, { type })
  Object.defineProperty(file, 'size', { value: Math.round(megabytes * 1024 * 1024) })
  return file
}

export function drop(...files: File[]) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement
  fireEvent.change(input, { target: { files } })
}

export function withFileNames(adapter: AxiosAdapter, calls: Call[]): AxiosAdapter {
  return (config) => {
    const index = calls.length
    const pending = adapter(config)
    if (config.data instanceof FormData) Object.assign(calls[index], { files: config.data.getAll('files').map(named) })
    return pending
  }
}

export function timingOut(adapter: AxiosAdapter, calls: Call[], url: string): AxiosAdapter {
  return async (config) => {
    if (config.url !== url) return adapter(config)
    const form = config.data as FormData
    const body = Object.fromEntries([...form.entries()].map(([key, value]) => [key, named(value)]))
    calls.push({ method: (config.method ?? 'get').toUpperCase(), url, body, timeout: config.timeout, files: form.getAll('files').map(named) } as Call)
    throw new AxiosError(`timeout of ${config.timeout}ms exceeded`, 'ECONNABORTED', config)
  }
}
