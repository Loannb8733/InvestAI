import { beforeAll, beforeEach, describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import { http } from '@/shared/api/http'
import { createFakeServer, ok } from '@/test/fakeServer'
import { renderWithQuery } from '@/test/render'
import PerformanceTab from './PerformanceTab'
import { INTEREST_CHART_SERIES, LEGEND_ITEM_WIDTH } from './chartSeries'

const server = createFakeServer()

beforeAll(() => {
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  server.reset({
    'GET /crowdfunding/performance': ok({
      projects: [
        {
          id: '1',
          project_name: 'BANDOL - 87 CAPELAN',
          platform: 'Test',
          status: 'active',
          invested: 1000,
          projected_interest_gross: 120,
          interest_earned: 40,
          annual_rate: 12,
          realized_xirr: 8,
          xirr_gap: -4,
          on_track: true,
          elapsed_months: 6,
          months: 12,
          progress_percent: 50,
          repayment_type: 'in_fine',
          tax_rate: 30,
        },
      ],
    }),
    'GET /crowdfunding/tax-report': ok(null),
  })
})

describe('Graphique « Intérêts Projetés vs Perçus » — légende', () => {
  const largeurApprox = (texte: string) => texte.length * 5.6 + 16

  it('chaque libellé tient dans la largeur allouée', () => {
    for (const serie of INTEREST_CHART_SERIES) {
      expect(largeurApprox(serie.label), serie.label).toBeLessThanOrEqual(LEGEND_ITEM_WIDTH)
    }
  })

  it('les clés, elles, ne tiendraient pas — le tooltip les porte', () => {
    const laPlusLongue = INTEREST_CHART_SERIES.reduce((a, b) => (a.key.length >= b.key.length ? a : b))
    expect(largeurApprox(laPlusLongue.key)).toBeGreaterThan(LEGEND_ITEM_WIDTH)
  })

  it('distingue les deux séries sans libellés identiques', () => {
    const libelles = INTEREST_CHART_SERIES.map((s) => s.label)
    expect(new Set(libelles).size).toBe(libelles.length)
  })

  it('garde des clés explicites pour le tooltip', () => {
    for (const serie of INTEREST_CHART_SERIES) {
      expect(serie.key).toMatch(/Intérêts/)
    }
  })
})

describe('PerformanceTab', () => {
  it('affiche le titre qui porte le sens du graphique', async () => {
    renderWithQuery(<PerformanceTab />)
    expect(await screen.findByText('Intérêts Projetés vs Perçus par Projet')).toBeInTheDocument()
    expect(screen.getByText('montants bruts de fiscalité')).toBeInTheDocument()
  })
})
