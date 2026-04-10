import json
import logging
from datetime import date, datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from dependencies.auth import get_current_user
from schemas.auth import UserResponse
from services.bookings import BookingsService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/entities/bookings", tags=["bookings"])

_ALLOWED_QUERY_FIELDS = {"property_id", "owner_id", "status", "created_at"}


class BookingsData(BaseModel):
    property_id: str
    owner_id: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: str
    message: str = None
    total_price: float = None
    created_at: Optional[datetime] = None


class BookingsUpdateData(BaseModel):
    property_id: Optional[str] = None
    owner_id: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = None
    message: Optional[str] = None
    total_price: Optional[float] = None
    created_at: Optional[datetime] = None


class BookingsResponse(BaseModel):
    id: str
    user_id: str
    property_id: str
    owner_id: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: str
    message: Optional[str] = None
    total_price: Optional[float] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class BookingsListResponse(BaseModel):
    items: List[BookingsResponse]
    total: int
    skip: int
    limit: int


class BookingsBatchCreateRequest(BaseModel):
    items: List[BookingsData]


class BookingsBatchUpdateItem(BaseModel):
    id: str
    updates: BookingsUpdateData


class BookingsBatchUpdateRequest(BaseModel):
    items: List[BookingsBatchUpdateItem]


class BookingsBatchDeleteRequest(BaseModel):
    ids: List[str]


def _parse_query(query: Optional[str]) -> Optional[dict]:
    if not query:
        return None
    try:
        raw = json.loads(query)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid query JSON format")
    return {k: v for k, v in raw.items() if k in _ALLOWED_QUERY_FIELDS} or None


@router.get("", response_model=BookingsListResponse)
async def query_bookings(
    query: str = Query(None),
    sort: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
    try:
        return await service.get_list(skip=skip, limit=limit, query_dict=_parse_query(query), sort=sort, user_id=str(current_user.id))
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error querying bookings: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/all", response_model=BookingsListResponse)
async def query_bookings_all(
    query: str = Query(None),
    sort: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
    try:
        return await service.get_list(skip=skip, limit=limit, query_dict=_parse_query(query), sort=sort)
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error querying all bookings: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/{id}", response_model=BookingsResponse)
async def get_booking(
    id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
    try:
        result = await service.get_by_id(id, user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=404, detail="Booking not found")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error fetching booking %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("", response_model=BookingsResponse, status_code=201)
async def create_booking(
    data: BookingsData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
    try:
        result = await service.create(data.model_dump(), user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=400, detail="Failed to create booking")
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Error creating booking: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("/batch", response_model=List[BookingsResponse], status_code=201)
async def create_bookings_batch(
    request: BookingsBatchCreateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
    results = []
    try:
        for item_data in request.items:
            result = await service.create(item_data.model_dump(), user_id=str(current_user.id))
            if result:
                results.append(result)
        return results
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch create bookings: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch create failed")


@router.put("/batch", response_model=List[BookingsResponse])
async def update_bookings_batch(
    request: BookingsBatchUpdateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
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
        logger.error("Error in batch update bookings: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch update failed")


@router.put("/{id}", response_model=BookingsResponse)
async def update_booking(
    id: str,
    data: BookingsUpdateData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
    try:
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        result = await service.update(id, update_dict, user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=404, detail="Booking not found")
        return result
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Error updating booking %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.delete("/batch")
async def delete_bookings_batch(
    request: BookingsBatchDeleteRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
    deleted_count = 0
    try:
        for item_id in request.ids:
            if await service.delete(item_id, user_id=str(current_user.id)):
                deleted_count += 1
        return {"message": f"Successfully deleted {deleted_count} bookings", "deleted_count": deleted_count}
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch delete bookings: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch delete failed")


@router.delete("/{id}")
async def delete_booking(
    id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = BookingsService(db)
    try:
        if not await service.delete(id, user_id=str(current_user.id)):
            raise HTTPException(status_code=404, detail="Booking not found")
        return {"message": "Booking deleted successfully", "id": id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error deleting booking %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")
