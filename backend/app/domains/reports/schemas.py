from pydantic import BaseModel, Field, field_validator

_CRYPTO_CLASSES = {"L1", "L2", "DeFi", "Stable", "Meme", "Other"}


class RebalancingRequest(BaseModel):
    """Request body for rebalancing report."""

    target_allocations: dict[str, float] = Field(
        ...,
        description=(
            "Target allocation per crypto class. Keys: L1, L2, DeFi, Stable, Meme, Other. Values: 0.0–1.0."  # noqa: RUF001
        ),
        examples=[{"L1": 0.50, "Stable": 0.20, "DeFi": 0.20, "Meme": 0.10}],
    )

    @field_validator("target_allocations")
    @classmethod
    def validate_allocations(cls, v: dict[str, float]) -> dict[str, float]:
        """Clés parmi les six classes crypto, poids entre 0 et 1, somme à 1 (± 0,01)."""
        for key in v:
            if key not in _CRYPTO_CLASSES:
                raise ValueError(f"Invalid category '{key}'. Allowed: {', '.join(sorted(_CRYPTO_CLASSES))}")
        total = sum(v.values())
        if not (0.99 <= total <= 1.01):
            raise ValueError(f"Allocations must sum to 1.0 (got {total:.4f})")
        for key, val in v.items():
            if val < 0 or val > 1:
                raise ValueError(f"Allocation for '{key}' must be between 0 and 1")
        return v


class TaxSummaryResponse(BaseModel):
    """Synthèse 2086 de l'année ; flat_tax_30, ir_12_8 et ps_17_2 sont des alias dépréciés des montants PFU."""

    year: int
    nb_cessions: int
    total_cessions: float | int
    total_plus_values: float | int
    total_moins_values: float | int
    net_plus_value: float | int
    taxable_plus_value: float | int
    exempt: bool
    exemption_threshold: float
    pfu_rate: float
    pfu_ir_rate: float
    pfu_ps_rate: float
    pfu_total: float | int
    pfu_ir: float | int
    pfu_ps: float | int
    flat_tax_30: float | int
    ir_12_8: float | int
    ps_17_2: float | int


class DriftCategory(BaseModel):
    """Écart d'une classe crypto à sa cible."""

    category: str
    label: str
    current_value: float
    current_pct: float
    target_pct: float
    drift_pct: float
    drift_eur: float


class RebalancingDriftResponse(BaseModel):
    """Écart à l'allocation cible ; targets vaut null tant qu'aucune cible n'est définie."""

    targets: dict[str, float] | None
    categories: list[DriftCategory]
    max_drift_pct: float
    total_crypto_value: float
