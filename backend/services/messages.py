import logging
import uuid
from typing import Any, Dict, List, Optional

from models.messages import Messages
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


class MessagesService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, data: Dict[str, Any], user_id: Optional[str] = None) -> Optional[Messages]:
        try:
            data['id'] = str(uuid.uuid4())
            if user_id:
                data['user_id'] = user_id
            obj = Messages(**data)
            self.db.add(obj)
            await self.db.commit()
            await self.db.refresh(obj)
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error("Error creating message: %s", str(e))
            raise

    async def get_by_id(self, obj_id: str, user_id: Optional[str] = None) -> Optional[Messages]:
        try:
            query = select(Messages).where(Messages.id == obj_id)
            if user_id:
                query = query.where(Messages.user_id == user_id)
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error("Error fetching message %s: %s", obj_id, str(e))
            raise

    async def get_list(
        self,
        skip: int = 0,
        limit: int = 20,
        user_id: Optional[str] = None,
        query_dict: Optional[Dict[str, Any]] = None,
        sort: Optional[str] = None,
    ) -> Dict[str, Any]:
        try:
            query = select(Messages)
            count_query = select(func.count(Messages.id))

            if user_id:
                query = query.where(Messages.user_id == user_id)
                count_query = count_query.where(Messages.user_id == user_id)

            if query_dict:
                for field, value in query_dict.items():
                    if hasattr(Messages, field):
                        query = query.where(getattr(Messages, field) == value)
                        count_query = count_query.where(getattr(Messages, field) == value)

            total = (await self.db.execute(count_query)).scalar()

            if sort:
                field_name = sort.lstrip('-')
                if hasattr(Messages, field_name):
                    col = getattr(Messages, field_name)
                    query = query.order_by(col.desc() if sort.startswith('-') else col)
            else:
                query = query.order_by(Messages.created_at.desc())

            items = (await self.db.execute(query.offset(skip).limit(limit))).scalars().all()
            return {"items": items, "total": total, "skip": skip, "limit": limit}
        except Exception as e:
            logger.error("Error fetching messages list: %s", str(e))
            raise

    async def update(self, obj_id: str, update_data: Dict[str, Any], user_id: Optional[str] = None) -> Optional[Messages]:
        try:
            obj = await self.get_by_id(obj_id, user_id=user_id)
            if not obj:
                return None
            for key, value in update_data.items():
                if hasattr(obj, key) and key not in ('id', 'user_id'):
                    setattr(obj, key, value)
            await self.db.commit()
            await self.db.refresh(obj)
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error("Error updating message %s: %s", obj_id, str(e))
            raise

    async def mark_conversation_read(self, receiver_id: str, property_id: str, sender_id: str) -> int:
        """Marque comme lus tous les messages non lus d'une conversation."""
        try:
            from sqlalchemy import update as sa_update
            stmt = (
                sa_update(Messages)
                .where(
                    Messages.receiver_id == receiver_id,
                    Messages.property_id == property_id,
                    Messages.sender_id == sender_id,
                    Messages.is_read == False,  # noqa: E712
                )
                .values(is_read=True)
            )
            result = await self.db.execute(stmt)
            await self.db.commit()
            return result.rowcount
        except Exception as e:
            await self.db.rollback()
            logger.error("Error marking conversation as read: %s", str(e))
            raise

    async def delete(self, obj_id: str, user_id: Optional[str] = None) -> bool:
        try:
            obj = await self.get_by_id(obj_id, user_id=user_id)
            if not obj:
                return False
            await self.db.delete(obj)
            await self.db.commit()
            return True
        except Exception as e:
            await self.db.rollback()
            logger.error("Error deleting message %s: %s", obj_id, str(e))
            raise
