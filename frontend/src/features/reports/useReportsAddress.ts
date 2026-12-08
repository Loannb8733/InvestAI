import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'

const TABS = ['exports', 'fiscal', 'strategy', 'optimisations'] as const
const SECTIONS = ['frais', 'moins-values', 'revenus', 'backtest'] as const

export type OptimizationSection = (typeof SECTIONS)[number]

const match = <T extends string>(values: readonly T[], raw: string | null) =>
  values.find((value) => value === raw?.trim().toLowerCase())

function canonical(params: URLSearchParams) {
  const next = new URLSearchParams(params)
  const tab = match(TABS, params.get('tab'))
  const section = tab === 'optimisations' ? match(SECTIONS, params.get('section')) : undefined
  if (tab) next.set('tab', tab)
  else next.delete('tab')
  if (section) next.set('section', section)
  else next.delete('section')
  return next
}

export function useReportsAddress() {
  const [params, setParams] = useSearchParams()
  const fixed = canonical(params)
  const target = fixed.toString()
  const stale = target !== params.toString()
  const requested = useRef(target)

  useEffect(() => {
    requested.current = target
    if (stale) setParams(new URLSearchParams(target), { replace: true })
  }, [stale, target, setParams])

  const go = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(fixed)
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key)
      else next.set(key, value)
    }
    if (next.toString() === requested.current) return
    requested.current = next.toString()
    setParams(next)
  }

  return {
    tab: match(TABS, fixed.get('tab')) ?? 'exports',
    section: match(SECTIONS, fixed.get('section')) ?? 'frais',
    openTab: (value: string) => go({ tab: value, section: null }),
    openSection: (value: OptimizationSection) => go({ tab: 'optimisations', section: value }),
  }
}
