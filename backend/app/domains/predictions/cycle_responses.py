from app.domains.predictions.responses import Number, Open


class RegimeProbabilities(Open):
    bullish: Number
    bearish: Number
    top: Number
    bottom: Number


class BtcRegime(Open):
    dominant_regime: str
    confidence: Number
    description: str
    probabilities: RegimeProbabilities


class MarketSignal(Open):
    name: str
    value: Number
    signal: str
    strength: Number
    description: str


class PortfolioRegime(Open):
    dominant_regime: str
    probabilities: RegimeProbabilities


class AssetCycle(Open):
    symbol: str
    name: str | None
    asset_type: str
    value: Number
    dominant_regime: str
    regime_6phase: str
    confidence: Number
    probabilities: RegimeProbabilities
    drawdown_from_ath: Number
    btc_correlation: Number | None
    is_resilient: bool


class CycleAdvice(Open):
    action: str
    title: str
    description: str
    priority: str


class TurningPoint(Open):
    estimated_price: Number
    estimated_date: str
    estimated_days: int
    distance_pct: Number
    confidence: Number
    method: str
    support_level: Number | None = None
    resistance_level: Number | None = None


class OuParameters(Open):
    mu: Number
    sigma: Number
    theta: Number


class TopBottomEstimate(Open):
    symbol: str
    current_price: Number
    current_regime: str
    cycle_position: int
    next_top: TurningPoint
    next_bottom: TurningPoint
    ou_parameters: OuParameters


class TopBottomEstimates(Open):
    btc: TopBottomEstimate | None
    per_asset: list[TopBottomEstimate]


class DistributionDiagnostic(Open):
    symbol: str
    name: str | None
    weight_pct: Number
    dominant_regime: str
    rsi: Number | None
    top_bearish_prob: Number
    sell_priority: str
    signals: list[str]


class TimeToPivot(Open):
    current_phase: str
    next_phase: str
    estimated_days: int
    confidence: Number
    cycle_position: int


class MarketCycleResponse(Open):
    market_regime: BtcRegime | None
    market_signals: list[MarketSignal]
    portfolio_regime: PortfolioRegime
    per_asset: list[AssetCycle]
    cycle_position: int
    cycle_advice: list[CycleAdvice]
    fear_greed: int | None
    btc_dominance: Number | None
    display_thresholds: dict[str, dict[str, Number]]
    top_bottom_estimates: TopBottomEstimates
    distribution_diagnostic: list[DistributionDiagnostic]
    time_to_pivot: TimeToPivot | None
