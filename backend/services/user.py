import hashlib
import logging
import time
from typing import Optional

from models.auth import User
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


def _hash_id(user_id: str) -> str:
    return hashlib.sha256(user_id.encode()).hexdigest()[:8]


class UserService:
    @staticmethod
    async def get_user_profile(db: AsyncSession, user_id: str) -> Optional[User]:
        """Get user profile by user ID."""
        start_time = time.time()
        logger.debug("[DB_OP] Starting get_user_profile - user_hash: %s", _hash_id(user_id))
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        logger.debug("[DB_OP] Get user profile completed in %.4fs - found: %s", time.time() - start_time, user is not None)
        return user

    @staticmethod
    async def update_user_profile(db: AsyncSession, user_id: str, name: Optional[str] = None) -> Optional[User]:
        """Update user profile."""
        start_time = time.time()
        logger.debug("[DB_OP] Starting update_user_profile - user_hash: %s", _hash_id(user_id))
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        logger.debug("[DB_OP] User lookup completed in %.4fs - found: %s", time.time() - start_time, user is not None)

        if user and name is not None:
            start_time_update = time.time()
            user.name = name
            await db.commit()
            await db.refresh(user)
            logger.debug("[DB_OP] User profile update completed in %.4fs", time.time() - start_time_update)

        return user
