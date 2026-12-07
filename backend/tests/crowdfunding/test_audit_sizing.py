import pytest

from app.domains.crowdfunding.audit.scoring import Exposure, suggest_investment

WEALTH = Exposure(total=100_000.0, cash=0.0, crowdfunding=0.0)


def _suggest(exposure: Exposure = WEALTH, **fields: object) -> dict:
    data = {"verdict": "INVESTIR", "risk_score": 3, "correlation_score": 0.1, **fields}
    return suggest_investment(data, exposure)


def test_a_project_not_to_invest_in_gets_nothing() -> None:
    assert _suggest(verdict="NE_PAS_INVESTIR")["suggested_investment"] == 0


def test_a_solid_project_gets_five_percent_of_wealth_whatever_the_cash() -> None:
    assert _suggest()["suggested_investment"] == 5000


def test_a_project_under_watch_gets_half_of_a_solid_one() -> None:
    assert _suggest(verdict="VIGILANCE")["suggested_investment"] == 2500


@pytest.mark.parametrize(("risk", "amount"), [(3, 5000), (5, 3700), (7, 2500), (9, 1200)])
def test_the_amount_shrinks_as_the_risk_grows(risk: int, amount: int) -> None:
    assert _suggest(risk_score=risk)["suggested_investment"] == amount


def test_crowdfunding_overall_stays_within_the_ability_to_bear_loss() -> None:
    exposure = Exposure(total=100_000.0, crowdfunding=9_450.0)
    assert _suggest(exposure)["suggested_investment"] == 500


def test_no_room_left_means_nothing_to_invest() -> None:
    exposure = Exposure(total=100_000.0, crowdfunding=10_000.0)
    assert _suggest(exposure)["suggested_investment"] == 0


def test_an_amount_under_the_minimum_ticket_is_not_rounded_up() -> None:
    assert _suggest(Exposure(total=1_500.0))["suggested_investment"] == 0


def test_amounts_are_whole_hundreds() -> None:
    for total in (12_345.0, 54_321.0, 98_765.0):
        assert _suggest(Exposure(total=total), verdict="VIGILANCE", risk_score=6)["suggested_investment"] % 100 == 0


def test_an_unknown_wealth_falls_back_on_the_regulatory_thousand_euros() -> None:
    assert _suggest(Exposure())["suggested_investment"] == 1000


def test_the_amount_is_explained() -> None:
    explanation = _suggest(verdict="VIGILANCE")["points_vigilance"][0]
    assert explanation.startswith("Montant suggéré : 2 500 €")
    assert "ECSP" in explanation


def test_the_explanation_says_which_wealth_was_used() -> None:
    declared = _suggest(Exposure(total=100_000.0, declared=True))["points_vigilance"][0]
    tracked = _suggest()["points_vigilance"][0]
    assert "patrimoine global déclaré" in declared
    assert "déclarez votre patrimoine global dans les Réglages" in tracked
