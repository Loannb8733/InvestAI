import unicodedata
import uuid
from dataclasses import dataclass, field
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.crowdfunding.dashboard import capital_outstanding
from app.domains.crowdfunding.repository import repayments_by_project, user_projects
from app.domains.dashboard.metrics.service import metrics_service
from app.domains.identity.models import User

MAX_LTV = 80
MIN_MARGIN = 10
TICKET = 100
PROJECT_SHARE = 0.05
LOSS_CAPACITY = 0.10
UNKNOWN_WEALTH_BASE = 1000.0
VERDICT_FACTORS = {"INVESTIR": 1.0, "VIGILANCE": 0.5}
RISK_FACTORS = ((3, 1.0), (5, 0.75), (7, 0.5))
RISKIEST_FACTOR = 0.25
TIMES = " \u00d7 "
KNOWN_BASE = (
    "5 % du patrimoine suivi dans l'application (seuil ECSP art. 21-7 ; "
    "déclarez votre patrimoine global dans les Réglages)"
)
DECLARED_BASE = "5 % du patrimoine global déclaré (seuil ECSP art. 21-7)"
UNKNOWN_BASE = "1 000 € (seuil ECSP art. 21-7, patrimoine inconnu)"
CAPPED = "pour garder le crowdfunding sous 10 % du patrimoine (capacité à supporter des pertes, art. 21-5)"


RULE_TOPICS = ("ltv", "marge", "commercialisation", "rang", "hypothe", "garantie", "permis", "pc ", "purge")
UNDER_REVIEW = ("en cours", "non purge", "recours", "depose", "instruction")
KEY_RATIOS = {"margin_percent": "marge", "ltv": "LTV", "ltc": "LTC"}


def _plain(text: object) -> str:
    decomposed = unicodedata.normalize("NFD", str(text or "").lower())
    return "".join(char for char in decomposed if unicodedata.category(char) != "Mn")


def _first_rank(guarantee: dict[str, Any]) -> bool:
    rank = _plain(guarantee.get("rank"))
    return "1" in rank or "premier" in rank


def _threshold_flags(data: dict[str, Any], guarantees_read: bool) -> list[str]:
    flags = []
    ltv = data.get("ltv")
    if ltv is not None and ltv > MAX_LTV:
        flags.append(f"LTV élevé ({ltv:.1f}%) — risque d'endettement excessif")
    margin = data.get("margin_percent")
    if margin is not None and margin < MIN_MARGIN:
        flags.append(f"Marge faible ({margin:.1f}%) — peu de marge de sécurité")
    if data.get("pre_sales_percent") == 0:
        flags.append("Pas de pré-commercialisation — risque de sortie")
    guarantees = [guarantee for guarantee in data.get("guarantees") or [] if isinstance(guarantee, dict)]
    if guarantees and not any(_first_rank(guarantee) for guarantee in guarantees):
        flags.append("Pas d'hypothèque de 1er rang — garantie affaiblie")
    elif not guarantees and guarantees_read:
        flags.append("Aucune garantie identifiée dans les documents — vérifier les sûretés")
    if any(word in _plain(data.get("admin_status")) for word in UNDER_REVIEW):
        flags.append("Permis de construire non purgé — risque de recours ou de retard")
    return flags


def _missing_ratios(data: dict[str, Any]) -> None:
    missing = [label for key, label in KEY_RATIOS.items() if data.get(key) is None]
    vigilance = list(data.get("points_vigilance") or [])
    if missing:
        vigilance.append(f"Non communiqué dans les documents : {', '.join(missing)} — à demander à la plateforme")
    data["points_vigilance"] = vigilance


def add_red_flags(data: dict[str, Any], *, guarantees_read: bool = True) -> dict[str, Any]:
    """Alertes de seuil recalculées depuis les champs extraits, puis verdict durci.

    Les alertes du modèle qui portent sur un seuil (LTV, marge, pré-commercialisation, rang d'hypothèque, permis)
    sont écartées : sur de vrais dossiers, il en inventait que les champs qu'il venait d'extraire contredisaient.
    ``guarantees_read`` vaut faux pour l'analyse statique, qui ne lit pas les garanties : leur absence n'y prouve
    rien. Trois alertes ou plus : « NE_PAS_INVESTIR » ; deux : « INVESTIR » devient « VIGILANCE ».
    """
    own = [flag for flag in data.get("red_flags") or [] if not any(topic in _plain(flag) for topic in RULE_TOPICS)]
    flags = own + _threshold_flags(data, guarantees_read)
    _missing_ratios(data)
    data["red_flags"] = flags
    if len(flags) >= 3:
        data["verdict"] = "NE_PAS_INVESTIR"
    elif len(flags) >= 2 and data.get("verdict") == "INVESTIR":
        data["verdict"] = "VIGILANCE"
    return data


@dataclass
class Exposure:
    """Patrimoine valorisé comme le tableau de bord : marchés, liquidités et capital restant dû du crowdfunding."""

    total: float = 0.0
    cash: float = 0.0
    crowdfunding: float = 0.0
    platforms: list[str] = field(default_factory=list)
    declared: bool = False


async def portfolio_exposure(db: AsyncSession, user_id: uuid.UUID) -> Exposure:
    """Patrimoine global déclaré par l'utilisateur, à défaut celui suivi dans l'application.

    Les plateformes de ses projets servent de zones géographiques.
    """
    metrics = await metrics_service.get_user_dashboard_metrics(db, str(user_id), currency="EUR", days=0)
    cash = float(metrics.get("available_liquidity") or 0.0)
    projects = await user_projects(db, user_id)
    crowdfunding = capital_outstanding(projects, await repayments_by_project(db, [p.id for p in projects]))
    platforms = [project.platform for project in projects]
    user = await db.get(User, user_id)
    if user is not None and user.declared_net_worth_eur is not None:
        return Exposure(float(user.declared_net_worth_eur), cash, crowdfunding, platforms, declared=True)
    total = float(metrics.get("total_value") or 0.0) + cash + crowdfunding
    return Exposure(total, cash, crowdfunding, platforms)


def _allocation(exposure: Exposure) -> float:
    return exposure.total * PROJECT_SHARE if exposure.total > 0 else UNKNOWN_WEALTH_BASE


def _risk_factor(risk_score: float | None) -> float:
    risk = 5 if risk_score is None else risk_score
    return next((factor for ceiling, factor in RISK_FACTORS if risk <= ceiling), RISKIEST_FACTOR)


def _correlation_factor(correlation: float) -> float:
    if correlation > 0.5:
        return 0.4
    return 0.7 if correlation > 0.3 else 1.0


def _euros(amount: float) -> str:
    return f"{amount:,.0f} €".replace(",", " ")


def _geographic(location: str, platforms: list[str]) -> float:
    if not location or not platforms:
        return 0.0
    words = [word for word in location.split() if len(word) > 3]
    same_area = sum(1 for platform in platforms if any(word in platform.lower() for word in words))
    return same_area / len(platforms)


def _impact(correlation: float) -> str:
    if correlation > 0.6:
        return "degrade"
    if correlation > 0.3:
        return "neutre"
    return "ameliore"


def diversification(exposure: Exposure, data: dict[str, Any]) -> dict[str, Any]:
    """Impact du projet sur la diversification : concentration géographique, par type d'actif et rendement/risque.

    La part du crowdfunding ajoute le ticket que l'on suggérerait sans corrélation ; la zone se compare à la
    plateforme des projets existants, faute de localisation enregistrée.
    """
    geographic = _geographic((data.get("location") or "").lower(), exposure.platforms)
    ticket = _allocation(exposure)
    asset_type = (exposure.crowdfunding + ticket) / (exposure.total + ticket) if exposure.total > 0 else 0.0
    tri = data.get("tri") or 0
    risk_score = data.get("risk_score") or 5
    risk_return = min(1.0, (tri / 15.0) * (1 - risk_score / 10.0))
    correlation = min(1.0, max(0.0, round(geographic * 0.3 + asset_type * 0.4 + risk_return * 0.3, 2)))
    return {
        "diversification_impact": _impact(correlation),
        "correlation_score": correlation,
        "portfolio_concentration": {
            "geographic": {
                "score": round(geographic, 2),
                "detail": f"{int(geographic * 100)}% de projets dans la même zone",
            },
            "asset_type": {
                "score": round(asset_type, 2),
                "detail": f"Crowdfunding = {asset_type * 100:.1f}% du portefeuille après investissement",
            },
            "risk_return": {
                "score": round(risk_return, 2),
                "detail": f"TRI {tri}% avec score risque {risk_score}/10",
            },
        },
    }


def suggest_investment(data: dict[str, Any], exposure: Exposure) -> dict[str, Any]:
    """Montant suggéré, par tranches de 100 €, borné par les repères du règlement européen ECSP (UE 2020/1503).

    Base : 5 % du patrimoine, seuil au-delà duquel l'art. 21(7) impose un avertissement à l'investisseur non averti
    (1 000 € quand le patrimoine est inconnu). Elle est réduite selon le verdict (« Vigilance » : moitié), le score
    de risque et la corrélation avec le portefeuille, puis plafonnée pour que l'ensemble du crowdfunding reste sous
    la capacité à supporter des pertes de l'art. 21(5), 10 % du patrimoine. « Ne pas investir » donne 0 ; un
    montant sous le ticket de 100 € donne 0 plutôt que d'être arrondi vers le haut. Les liquidités ne bornent pas
    le montant : l'investisseur choisit d'où vient l'argent.
    """
    verdict = data.get("verdict", "VIGILANCE")
    correlation = data.get("correlation_score", 0)
    base = _allocation(exposure)
    factors = [
        (VERDICT_FACTORS.get(verdict, 0.0), f"verdict {verdict.lower().replace('_', ' ')}"),
        (_risk_factor(data.get("risk_score")), f"risque {data.get('risk_score', '?')}/10"),
        (_correlation_factor(correlation), f"corrélation {correlation * 100:.0f} %"),
    ]
    amount = base
    for factor, _ in factors:
        amount *= factor
    room = exposure.total * LOSS_CAPACITY - exposure.crowdfunding if exposure.total > 0 else amount
    amount = max(0.0, min(amount, room))
    suggested = int(amount // TICKET) * TICKET
    data["suggested_investment"] = suggested
    origin = (DECLARED_BASE if exposure.declared else KNOWN_BASE) if exposure.total > 0 else UNKNOWN_BASE
    steps = TIMES.join(f"{factor:g} ({label})".replace(".", ",") for factor, label in factors)
    explanation = f"Montant suggéré : {_euros(suggested)} — {origin} = {_euros(base)}{TIMES}{steps}"
    if exposure.total > 0 and room <= amount:
        explanation += f", plafonné à {_euros(max(room, 0))} {CAPPED}"
    if 0 < amount < TICKET:
        explanation += ", sous le ticket minimum de 100 €"
    data["points_vigilance"] = [f"{explanation}.", *(data.get("points_vigilance") or [])]
    return data
