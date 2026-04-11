import json
import logging
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from dependencies.auth import get_current_user
from schemas.auth import UserResponse
from services.messages import MessagesService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/entities/messages", tags=["messages"])

# Champs autorisés pour le filtrage (whitelist contre l'injection via query_dict)
_ALLOWED_QUERY_FIELDS = {"property_id", "sender_id", "receiver_id", "is_read", "created_at"}


class MessagesData(BaseModel):
    property_id: str
    sender_id: str
    receiver_id: str
    content: str
    is_read: bool = None
    created_at: Optional[datetime] = None


class MessagesUpdateData(BaseModel):
    property_id: Optional[str] = None
    sender_id: Optional[str] = None
    receiver_id: Optional[str] = None
    content: Optional[str] = None
    is_read: Optional[bool] = None
    created_at: Optional[datetime] = None


class MessagesResponse(BaseModel):
    id: str
    user_id: str
    property_id: str
    sender_id: str
    receiver_id: str
    content: str
    is_read: Optional[bool] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class MessagesListResponse(BaseModel):
    items: List[MessagesResponse]
    total: int
    skip: int
    limit: int


class MessagesBatchCreateRequest(BaseModel):
    items: List[MessagesData]


class MessagesBatchUpdateItem(BaseModel):
    id: str
    updates: MessagesUpdateData


class MessagesBatchUpdateRequest(BaseModel):
    items: List[MessagesBatchUpdateItem]


class MessagesBatchDeleteRequest(BaseModel):
    ids: List[str]


def _parse_query(query: Optional[str]) -> Optional[dict]:
    if not query:
        return None
    try:
        raw = json.loads(query)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid query JSON format")
    # Whitelist des champs autorisés
    filtered = {k: v for k, v in raw.items() if k in _ALLOWED_QUERY_FIELDS}
    return filtered or None


@router.post("/mark-read")
async def mark_messages_read(
    property_id: str,
    sender_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Marque comme lus tous les messages d'une conversation reçus par l'utilisateur connecté."""
    service = MessagesService(db)
    try:
        result = await service.mark_conversation_read(
            receiver_id=str(current_user.id),
            property_id=property_id,
            sender_id=sender_id,
        )
        return {"updated": result}
    except Exception as e:
        logger.error("Error marking messages as read: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("", response_model=MessagesListResponse)
async def query_messages(
    query: str = Query(None),
    sort: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Liste les messages de l'utilisateur connecté."""
    service = MessagesService(db)
    try:
        return await service.get_list(skip=skip, limit=limit, query_dict=_parse_query(query), sort=sort, user_id=str(current_user.id))
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error querying messages: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/all", response_model=MessagesListResponse)
async def query_messages_all(
    query: str = Query(None),
    sort: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Liste tous les messages (filtrés par sender ou receiver = utilisateur connecté)."""
    service = MessagesService(db)
    try:
        return await service.get_list(skip=skip, limit=limit, query_dict=_parse_query(query), sort=sort)
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error querying all messages: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/{id}", response_model=MessagesResponse)
async def get_message(
    id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = MessagesService(db)
    try:
        result = await service.get_by_id(id, user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=404, detail="Message not found")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error fetching message %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("", response_model=MessagesResponse, status_code=201)
async def create_message(
    data: MessagesData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = MessagesService(db)
    try:
        result = await service.create(data.model_dump(), user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=400, detail="Failed to create message")
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Error creating message: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("/batch", response_model=List[MessagesResponse], status_code=201)
async def create_messages_batch(
    request: MessagesBatchCreateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = MessagesService(db)
    results = []
    try:
        for item_data in request.items:
            result = await service.create(item_data.model_dump(), user_id=str(current_user.id))
            if result:
                results.append(result)
        return results
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch create messages: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch create failed")


@router.put("/batch", response_model=List[MessagesResponse])
async def update_messages_batch(
    request: MessagesBatchUpdateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = MessagesService(db)
    results = []
    try:
        for item in request.items:
            update_dict = {k: v for k, v in item.updates.model_dump().items() if v is not None}
            result = await service.update(item.id, update_dict, user_id=str(current_user.id))
            if result:
                results.append(result)
        return results
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch update messages: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch update failed")


@router.put("/{id}", response_model=MessagesResponse)
async def update_message(
    id: str,
    data: MessagesUpdateData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = MessagesService(db)
    try:
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        result = await service.update(id, update_dict, user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=404, detail="Message not found")
        return result
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Error updating message %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.delete("/batch")
async def delete_messages_batch(
    request: MessagesBatchDeleteRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = MessagesService(db)
    deleted_count = 0
    try:
        for item_id in request.ids:
            if await service.delete(item_id, user_id=str(current_user.id)):
                deleted_count += 1
        return {"message": f"Successfully deleted {deleted_count} messages", "deleted_count": deleted_count}
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch delete messages: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch delete failed")


@router.delete("/{id}")
async def delete_message(
    id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = MessagesService(db)
    try:
        if not await service.delete(id, user_id=str(current_user.id)):
            raise HTTPException(status_code=404, detail="Message not found")
        return {"message": "Message deleted successfully", "id": id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error deleting message %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")
