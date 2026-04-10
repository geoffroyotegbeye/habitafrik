import logging
import uuid
from typing import Any, Dict, List, Optional

from models.properties import Properties
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


class PropertiesService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, data: Dict[str, Any], user_id: Optional[str] = None) -> Optional[Properties]:
        try:
            data['id'] = str(uuid.uuid4())
            if user_id:
                data['user_id'] = user_id
            obj = Properties(**data)
            self.db.add(obj)
            await self.db.commit()
            await self.db.refresh(obj)
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error("Error creating property: %s", str(e))
            raise

    async def get_by_id(self, obj_id: str, user_id: Optional[str] = None) -> Optional[Properties]:
        try:
            query = select(Properties).where(Properties.id == obj_id)
            if user_id:
                query = query.where(Properties.user_id == user_id)
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error("Error fetching property %s: %s", obj_id, str(e))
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
            query = select(Properties)
            count_query = select(func.count(Properties.id))

            if user_id:
                query = query.where(Properties.user_id == user_id)
                count_query = count_query.where(Properties.user_id == user_id)

            if query_dict:
                for field, value in query_dict.items():
                    if hasattr(Properties, field):
                        query = query.where(getattr(Properties, field) == value)
                        count_query = count_query.where(getattr(Properties, field) == value)

            total = (await self.db.execute(count_query)).scalar()

            if sort:
                field_name = sort.lstrip('-')
                if hasattr(Properties, field_name):
                    col = getattr(Properties, field_name)
                    query = query.order_by(col.desc() if sort.startswith('-') else col)
            else:
                query = query.order_by(Properties.created_at.desc())

            items = (await self.db.execute(query.offset(skip).limit(limit))).scalars().all()
            return {"items": items, "total": total, "skip": skip, "limit": limit}
        except Exception as e:
            logger.error("Error fetching properties list: %s", str(e))
            raise

    async def update(self, obj_id: str, update_data: Dict[str, Any], user_id: Optional[str] = None) -> Optional[Properties]:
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
            logger.error("Error updating property %s: %s", obj_id, str(e))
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
            logger.error("Error deleting property %s: %s", obj_id, str(e))
            raise
