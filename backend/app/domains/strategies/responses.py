from pydantic import BaseModel, ConfigDict

Number = float | int


class Open(BaseModel):
    """Réponse décrite champ par champ ; un champ ajouté par le service passe tel quel."""

    model_config = ConfigDict(extra="allow")


class PerformanceLine(Open):
    action_id: str
    symbol: str
    action: str
    direction: str
    amount_eur: Number
    executed_at: str
    price_at_execution: Number
    price_at_execution_date: str
    current_price: Number
    current_price_date: str
    pnl_eur: Number
    pnl_pct: Number
    baseline_eur: Number


class NonEvaluableAction(Open):
    action_id: str
    symbol: str | None
    action: str
    reason: str


class StrategyPerformanceResponse(Open):
    strategy_id: str
    strategy_name: str
    strategy_status: str
    lines: list[PerformanceLine]
    non_evaluable: list[NonEvaluableAction]
    total_impact_eur: Number
    baseline_no_action_eur: Number
    vs_baseline_eur: Number
    executed_count: int
    skipped_count: int
    pending_count: int
    non_evaluable_count: int
    follow_rate_pct: Number | None
    evaluated_count: int
    sell_note: str


class ActionUpdateResponse(Open):
    id: str
    status: str
    amount: Number | None
