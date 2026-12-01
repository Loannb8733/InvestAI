import pytest
import time_machine
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.identity.models import User
from app.domains.identity.tokens import create_token
from tests.analytics.test_analytics_http_golden import FROZEN_NOW, _seed_history, _seed_portfolio

SCOPED_ROUTES = [
    ("GET", "/api/v1/analytics/correlation"),
    ("GET", "/api/v1/analytics/diversification"),
    ("GET", "/api/v1/analytics/performance"),
    ("GET", "/api/v1/analytics/stress-test"),
    ("GET", "/api/v1/analytics/beta"),
    ("GET", "/api/v1/analytics/monte-carlo?simulations=1000"),
    ("GET", "/api/v1/analytics/xirr"),
    ("GET", "/api/v1/analytics/optimize"),
    ("POST", "/api/v1/analytics/rebalance"),
]
EQUAL_WEIGHTS = {"BTC": 25, "ETH": 25, "SOL": 25, "AAPL": 25}

pytestmark = pytest.mark.usefixtures("empty_test_redis", "offline")


def _bearer(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_token(str(user.id))}"}


def _scoped(url: str, portfolio_id: str) -> str:
    return f"{url}{'&' if '?' in url else '?'}portfolio_id={portfolio_id}"


async def _empty_portfolio(client: AsyncClient, headers: dict[str, str]) -> str:
    response = await client.post("/api/v1/portfolios", json={"name": "Vide"}, headers=headers)
    assert response.status_code == 201, response.text
    return str(response.json()["id"])


async def test_a_portfolio_of_someone_else_is_never_analysed(
    client: AsyncClient, db_session: AsyncSession, regular_user: User, admin_user: User
) -> None:
    with time_machine.travel(FROZEN_NOW, tick=False):
        await _seed_history(db_session)
        portfolio_id = await _seed_portfolio(client, _bearer(regular_user))
        for method, url in SCOPED_ROUTES:
            body = EQUAL_WEIGHTS if method == "POST" else None
            response = await client.request(method, _scoped(url, portfolio_id), json=body, headers=_bearer(admin_user))
            assert response.status_code == 404, (url, response.status_code, response.text)


async def test_a_malformed_portfolio_id_is_rejected(client: AsyncClient, regular_user: User) -> None:
    for method, url in SCOPED_ROUTES:
        body = EQUAL_WEIGHTS if method == "POST" else None
        response = await client.request(method, _scoped(url, "pas-un-uuid"), json=body, headers=_bearer(regular_user))
        assert response.status_code == 422, (url, response.status_code)


async def test_xirr_optimisation_and_rebalancing_follow_the_chosen_portfolio(
    client: AsyncClient, db_session: AsyncSession, regular_user: User
) -> None:
    headers = _bearer(regular_user)
    with time_machine.travel(FROZEN_NOW, tick=False):
        await _seed_history(db_session)
        invested = await _seed_portfolio(client, headers)
        empty = await _empty_portfolio(client, headers)

        account_xirr = (await client.get("/api/v1/analytics/xirr", headers=headers)).json()["xirr"]
        invested_xirr = (await client.get(_scoped("/api/v1/analytics/xirr", invested), headers=headers)).json()["xirr"]
        empty_xirr = (await client.get(_scoped("/api/v1/analytics/xirr", empty), headers=headers)).json()["xirr"]
        assert account_xirr is not None
        assert invested_xirr == account_xirr
        assert empty_xirr is None

        assert (await client.get("/api/v1/analytics/optimize", headers=headers)).status_code == 200
        assert (await client.get(_scoped("/api/v1/analytics/optimize", invested), headers=headers)).status_code == 200
        assert (await client.get(_scoped("/api/v1/analytics/optimize", empty), headers=headers)).status_code == 400

        account_orders = await client.post("/api/v1/analytics/rebalance", json=EQUAL_WEIGHTS, headers=headers)
        empty_orders = await client.post(
            _scoped("/api/v1/analytics/rebalance", empty), json=EQUAL_WEIGHTS, headers=headers
        )
        assert len(account_orders.json()["orders"]) == 4
        assert empty_orders.json()["orders"] == []


async def test_diversification_advice_agrees_in_number(
    client: AsyncClient, db_session: AsyncSession, regular_user: User
) -> None:
    headers = _bearer(regular_user)
    with time_machine.travel(FROZEN_NOW, tick=False):
        await _seed_history(db_session)
        await _seed_portfolio(client, headers)
        response = await client.get("/api/v1/analytics/diversification", headers=headers)
    messages = [r["message"] for r in response.json()["recommendations"]]
    assert "Seulement 2 classes d'actifs" in messages
    assert "Seulement 4 actifs en portefeuille" in messages
    assert not any("(s)" in message for message in messages)
