from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db.session import get_session
from app.domains.identity.dependencies import CurrentUser
from app.domains.portfolio.models import Portfolio

Session = Annotated[AsyncSession, Depends(get_session)]


async def owned_portfolio_id(session: AsyncSession, user_id: UUID, portfolio_id: UUID) -> str:
    """Identifiant du portefeuille s'il appartient à l'utilisateur, sinon 404 sans révéler son existence."""
    owned = await session.scalar(select(Portfolio.id).where(Portfolio.id == portfolio_id, Portfolio.user_id == user_id))
    if owned is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio non trouvé")
    return str(owned)


async def _portfolio_filter(
    user: CurrentUser, session: Session, portfolio_id: Annotated[UUID | None, Query()] = None
) -> str | None:
    return None if portfolio_id is None else await owned_portfolio_id(session, user.id, portfolio_id)


PortfolioFilter = Annotated[str | None, Depends(_portfolio_filter)]
