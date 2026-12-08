import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import DiversificationRadar from './DiversificationRadar'

vi.mock('@nivo/radar', () => ({ ResponsiveRadar: () => null }))
vi.mock('@/components/charts/nivo-theme', () => ({
  useNivoTheme: () => ({ theme: {}, color: () => '#000' }),
}))

const audit = {
  diversification_impact: 'degrade',
  correlation_score: 0.72,
  portfolio_concentration: { geographic: 0.8, asset_type: 0.4, risk_return: 0.2 },
  suggested_investment: 1000,
} as unknown as Parameters<typeof DiversificationRadar>[0]['audit']

describe('DiversificationRadar — accessibility (not colour-only)', () => {
  it('exposes the coloured bars as progressbars with numeric values', () => {
    render(<DiversificationRadar audit={audit} />)
    const bars = screen.getAllByRole('progressbar')
    expect(bars.length).toBe(4)
    const score = screen.getByLabelText(/Score de corrélation : 72\s%/)
    expect(score).toHaveAttribute('aria-valuenow', '72')
    expect(screen.getByLabelText(/Concentration Géographie : 80\s%/)).toBeInTheDocument()
  })

  it('reads backend axes given as score and detail', () => {
    const detailed = { ...audit, portfolio_concentration: { geographic: { score: 0.5, detail: 'Deux projets à Lyon' } } } as typeof audit
    render(<DiversificationRadar audit={detailed} />)
    expect(screen.getByLabelText(/Concentration Géographie : 50\s%/)).toBeInTheDocument()
    expect(screen.getByText('Deux projets à Lyon')).toBeInTheDocument()
  })

  it('distinguishes "dégrade" from "neutre" by icon, not colour alone', () => {
    const { container } = render(<DiversificationRadar audit={audit} />)
    expect(container.querySelector('.lucide-trending-down')).toBeTruthy()
  })
})
