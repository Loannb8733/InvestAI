import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'

const TABS = ['dashboard', 'projects', 'performance'] as const

export const PROJECTS_TAB = '/crowdfunding?tab=projects'

const match = (raw: string | null) => TABS.find((value) => value === raw?.trim().toLowerCase())

function canonical(params: URLSearchParams) {
  const next = new URLSearchParams(params)
  const tab = match(params.get('tab'))
  if (tab) next.set('tab', tab)
  else next.delete('tab')
  return next
}

export function useCrowdfundingAddress() {
  const [params, setParams] = useSearchParams()
  const fixed = canonical(params)
  const target = fixed.toString()
  const stale = target !== params.toString()
  const requested = useRef(target)

  useEffect(() => {
    requested.current = target
    if (stale) setParams(new URLSearchParams(target), { replace: true })
  }, [stale, target, setParams])

  const openTab = (value: string) => {
    const next = new URLSearchParams(fixed)
    if (value === 'dashboard') next.delete('tab')
    else next.set('tab', value)
    if (next.toString() === requested.current) return
    requested.current = next.toString()
    setParams(next)
  }

  return { tab: match(fixed.get('tab')) ?? 'dashboard', openTab }
}
