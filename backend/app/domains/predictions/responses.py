from decimal import Decimal

from pydantic import BaseModel, ConfigDict

Number = float | int


class Open(BaseModel):
    """Réponse décrite champ par champ ; un champ ajouté par le service passe tel quel."""

    model_config = ConfigDict(extra="allow")


class MarketEventResponse(Open):
    title: str
    date: str
    category: str
    description: str
    impact: str
    days_until: int


class AssetAccuracyResponse(Open):
    symbol: str
    samples: int
    avg_mape: Number | None
    direction_accuracy: Number | None


class BacktestResponse(Open):
    assets: list[AssetAccuracyResponse]
    overall_mape: Number | None
    overall_direction_accuracy: Number | None
    needs_retraining: bool
    days: int


class TrackRecordEntry(Open):
    date: str | None
    target_date: str | None
    predicted_price: Number | None
    actual_price: Number | None
    confidence_low: Number | None
    confidence_high: Number | None
    mape: Number | None
    direction_correct: bool | None
    ci_covered: bool | None


class TrackRecordSummary(Open):
    total_checked: int
    avg_mape: Number | None
    direction_accuracy: Number | None
    ci_coverage: Number | None


class TrackRecordResponse(Open):
    symbol: str
    records: list[TrackRecordEntry]
    summary: TrackRecordSummary


class PlannedOrderResponse(Open):
    id: str
    symbol: str
    action: str
    order_eur: Decimal | Number
    alpha_score: Number | None
    regime: str | None
    prob_ruin_before: Number | None
    prob_ruin_after: Number | None
    source: str
    status: str
    notes: str | None
    created_at: str | None


class PlannedOrderStatusResponse(Open):
    id: str
    status: str


class AlphaReason(Open):
    label: str
    detail: str
    score: Number


class DivergenceLog(Open):
    is_bullish_divergence: bool
    price_change_7d_pct: Number
    price_t: Number
    price_t7: Number
    rsi_t: Number
    rsi_t7: Number
    degraded: bool | None = None
    penalty: Number | None = None


class ScoredAsset(Open):
    symbol: str
    name: str | None
    asset_type: str
    score: Number
    value: Number
    weight_pct: Number
    current_price: Number
    predicted_7d_pct: Number
    prediction_source: str
    regime: str
    regime_confidence: Number
    reasons: list[AlphaReason]
    divergence_log: DivergenceLog | None


class TopAlphaResponse(Open):
    found: bool
    top_alpha: ScoredAsset | None = None
    concentration_risk: bool | None = None
    all_scores: list[ScoredAsset] | None = None
    total_portfolio_value: Number | None = None


class MonteCarloSummary(Open):
    expected_return: Number
    prob_positive: Number
    prob_loss_10: Number


class SignalValidationResponse(Open):
    found: bool | None = None
    reason: str | None = None
    symbol: str | None = None
    score: Number | None = None
    predicted_7d_pct: Number | None = None
    prediction_source: str | None = None
    regime: str | None = None
    tone: str | None = None
    amount_eur: Number | None = None
    current_weight_pct: Number | None = None
    post_purchase_weight_pct: Number | None = None
    weight_overflow: bool | None = None
    concentration_risk: bool | None = None
    concentration_status: str | None = None
    btc_correlation: Number | None = None
    prob_ruin_before: Number | None = None
    prob_ruin_after: Number | None = None
    risk_impact: str | None = None
    mc_before: MonteCarloSummary | None = None
    mc_after: MonteCarloSummary | None = None
    total_portfolio_value: Number | None = None
    ecart_eur: Number | None = None
    reasons: list[AlphaReason] | None = None
    divergence_log: DivergenceLog | None = None


class StrategyRow(Open):
    symbol: str
    name: str | None
    alpha_score: Number
    alpha_level: str
    regime: str
    regime_confidence: Number
    tone: str
    description: str
    value: Number
    weight_pct: Number
    predicted_7d_pct: Number
    is_resilient: bool


class StrategySummary(Open):
    favorable: int
    neutral: int
    unfavorable: int


class StrategyMapResponse(Open):
    rows: list[StrategyRow]
    total_portfolio_value: Number
    market_regime: str
    fear_greed: int | None
    summary: StrategySummary
