import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { rebalancing, saveBlob, today } from './mutations'
import { useRebalancingTargets } from './queries'
import type { Allocations, RebalancingData } from './types'

export const CATEGORY_KEYS = ['L1', 'L2', 'DeFi', 'Stable', 'Meme', 'Other'] as const

const DEFAULT_TARGETS: Record<string, number> = {
  L1: 50,
  L2: 10,
  DeFi: 15,
  Stable: 15,
  Meme: 5,
  Other: 5,
}

function toAllocations(targets: Record<string, number>): Allocations {
  const allocations: Allocations = {}
  for (const [k, v] of Object.entries(targets)) {
    if (v > 0) allocations[k] = v / 100
  }
  return allocations
}

export function useRebalancing() {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [targets, setTargets] = useState<Record<string, number>>(DEFAULT_TARGETS)
  const [data, setData] = useState<RebalancingData | null>(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [saving, setSaving] = useState(false)
  const userTouched = useRef(false)

  const { data: savedTargets } = useRebalancingTargets()
  useEffect(() => {
    if (!userTouched.current && savedTargets?.targets) {
      const pct: Record<string, number> = { ...DEFAULT_TARGETS }
      for (const k of Object.keys(pct)) pct[k] = 0
      for (const [k, v] of Object.entries(savedTargets.targets)) pct[k] = Math.round(v * 100)
      setTargets(pct)
    }
  }, [savedTargets])

  const totalPct = useMemo(() => Object.values(targets).reduce((s, v) => s + v, 0), [targets])

  const isValid = Math.abs(totalPct - 100) <= 1

  const updateTarget = useCallback((key: string, value: number) => {
    userTouched.current = true
    setTargets((prev) => ({ ...prev, [key]: Math.max(0, Math.min(100, value)) }))
  }, [])

  const handleSaveTargets = async () => {
    if (!isValid) return
    setSaving(true)
    try {
      await rebalancing.saveTargets(toAllocations(targets))
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.rebalancingTargets })
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.rebalancingDrift })
      toast({ title: 'Allocation cible enregistrée', description: 'Le dashboard suit désormais vos écarts vs cette cible.' })
    } catch {
      toast({ title: "Impossible d'enregistrer la cible", variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleCompute = async () => {
    if (!isValid) return
    setLoading(true)
    try {
      setData(await rebalancing.compute(toAllocations(targets)))
    } catch {
      toast({ title: 'Erreur lors du calcul', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const handleExportPDF = async () => {
    if (!isValid) return
    setExporting(true)
    try {
      const blob = await rebalancing.exportPdf(toAllocations(targets))
      saveBlob(blob, `rapport_reequilibrage_${today()}.pdf`)
      toast({ title: 'Rapport PDF téléchargé' })
    } catch {
      toast({ title: 'Erreur lors de l\'export', variant: 'destructive' })
    } finally {
      setExporting(false)
    }
  }

  return {
    targets,
    totalPct,
    isValid,
    updateTarget,
    data,
    loading,
    saving,
    exporting,
    handleSaveTargets,
    handleCompute,
    handleExportPDF,
  }
}
