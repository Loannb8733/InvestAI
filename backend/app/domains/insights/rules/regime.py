"""Conseil tiré du régime de marché dominant."""

from collections.abc import Callable

from app.domains.insights.results import InsightCategory, InsightSeverity, SmartInsight
from app.ml.regime.types import RegimeResult

_MIN_PROBABILITY = 0.30
_CONFIRMED_PROBABILITY = 0.55
_SPECULATION_WARNING_PROBABILITY = 0.60


def _bearish(probability: float) -> SmartInsight:
    confirmed = probability > _CONFIRMED_PROBABILITY
    actions = [
        {"type": "hold", "symbol": "PORTFOLIO", "reason": "Réduire l'exposition aux actifs risqués"},
        {"type": "hold", "symbol": "CASH", "reason": "Constituer une réserve de liquidités (20-30%)"},
    ]
    if probability > _SPECULATION_WARNING_PROBABILITY:
        actions.append(
            {"type": "sell", "symbol": "PORTFOLIO", "reason": "Éviter le levier et les positions spéculatives"}
        )
    return SmartInsight(
        category=InsightCategory.RISK,
        severity=InsightSeverity.CRITICAL if confirmed else InsightSeverity.WARNING,
        title="Marché baissier confirmé" if confirmed else "Tendance baissière détectée",
        message=(
            f"Le marché est en régime baissier ({probability * 100:.0f}% de probabilité). "
            "Réduisez l'exposition aux actifs risqués, "
            "constituez une réserve de liquidités (20-30% du portefeuille), "
            "évitez le levier et les achats impulsifs. "
            "Privilégiez le DCA progressif si vous souhaitez accumuler."
        ),
        metric_name="market_regime",
        current_value=probability,
        actions=actions,
    )


def _bottom(probability: float) -> SmartInsight:
    return SmartInsight(
        category=InsightCategory.OPPORTUNITY,
        severity=InsightSeverity.INFO,
        title="Creux potentiel détecté",
        message=(
            f"Le marché montre des signes de creux ({probability * 100:.0f}%). "
            "Cela pourrait être une zone d'accumulation si votre horizon est long terme. "
            "DCA recommandé — ne tentez pas de deviner le point bas exact."
        ),
        metric_name="market_regime",
        current_value=probability,
        actions=[{"type": "buy", "symbol": "PORTFOLIO", "reason": "Zone d'accumulation potentielle via DCA"}],
    )


def _bullish(probability: float) -> SmartInsight:
    return SmartInsight(
        category=InsightCategory.OPPORTUNITY,
        severity=InsightSeverity.INFO,
        title="Marché haussier",
        message=(
            f"Le marché est en tendance haussière ({probability * 100:.0f}%). "
            "Conditions favorables pour vos positions. "
            "Préparez vos niveaux de prise de profits."
        ),
        metric_name="market_regime",
        current_value=probability,
    )


def _top(probability: float) -> SmartInsight:
    return SmartInsight(
        category=InsightCategory.RISK,
        severity=InsightSeverity.CRITICAL if probability > _CONFIRMED_PROBABILITY else InsightSeverity.WARNING,
        title="Sommet potentiel détecté",
        message=(
            f"Le marché montre des signes de surchauffe ({probability * 100:.0f}%). "
            "Prenez des profits partiels (20-30%), "
            "renforcez vos stop-loss et évitez les achats impulsifs."
        ),
        metric_name="market_regime",
        current_value=probability,
        actions=[
            {"type": "sell", "symbol": "PORTFOLIO", "reason": "Prendre des profits partiels"},
            {"type": "hold", "symbol": "PORTFOLIO", "reason": "Renforcer les stop-loss"},
        ],
    )


_BUILDERS: dict[str, Callable[[float], SmartInsight]] = {
    "bearish": _bearish,
    "bottom": _bottom,
    "bullish": _bullish,
    "top": _top,
}


def regime_insight(regime: RegimeResult) -> SmartInsight | None:
    """Conseil du régime dominant ; rien sous 30 % de probabilité ou pour un régime sans conseil."""
    probability = regime.probabilities.get(regime.dominant_regime, 0)
    builder = _BUILDERS.get(regime.dominant_regime)
    if probability < _MIN_PROBABILITY or builder is None:
        return None
    return builder(probability)
