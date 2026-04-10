import json
import logging
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from dependencies.auth import get_current_user
from schemas.auth import UserResponse
from services.properties import PropertiesService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/entities/properties", tags=["properties"])

_ALLOWED_QUERY_FIELDS = {
    "city", "neighborhood", "property_type", "rental_type", "status",
    "bedrooms", "bathrooms", "living_rooms", "furnished", "has_parking",
    "has_pool", "has_wifi", "has_ac", "has_security",
}


class PropertiesData(BaseModel):
    # Infos principales
    title: str
    description: Optional[str] = None
    property_type: str
    status: str
    rental_type: Optional[str] = None

    # Pièces
    bedrooms: Optional[int] = Field(None, ge=0)
    living_rooms: Optional[int] = Field(None, ge=0)
    bathrooms: Optional[int] = Field(None, ge=0)
    toilets: Optional[int] = Field(None, ge=0)
    floor: Optional[int] = Field(None, ge=0)

    # Superficie & prix
    area_sqm: Optional[float] = Field(None, gt=0)
    price_daily: Optional[float] = Field(None, gt=0)
    price_weekly: Optional[float] = Field(None, gt=0)
    price_monthly: Optional[float] = Field(None, gt=0)

    # Localisation
    address: Optional[str] = None
    city: str
    neighborhood: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    # Équipements
    furnished: Optional[bool] = False
    has_parking: Optional[bool] = False
    has_pool: Optional[bool] = False
    has_garden: Optional[bool] = False
    has_balcony: Optional[bool] = False
    has_elevator: Optional[bool] = False
    has_security: Optional[bool] = False
    has_generator: Optional[bool] = False
    has_water_tank: Optional[bool] = False
    has_wifi: Optional[bool] = False
    has_ac: Optional[bool] = False

    # Règles
    rules: Optional[str] = None

    # Photos (jusqu'à 7)
    photo_1: Optional[str] = None
    photo_2: Optional[str] = None
    photo_3: Optional[str] = None
    photo_4: Optional[str] = None
    photo_5: Optional[str] = None
    photo_6: Optional[str] = None
    photo_7: Optional[str] = None

    created_at: Optional[datetime] = None


class PropertiesUpdateData(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    property_type: Optional[str] = None
    status: Optional[str] = None
    rental_type: Optional[str] = None
    bedrooms: Optional[int] = Field(None, ge=0)
    living_rooms: Optional[int] = Field(None, ge=0)
    bathrooms: Optional[int] = Field(None, ge=0)
    toilets: Optional[int] = Field(None, ge=0)
    floor: Optional[int] = Field(None, ge=0)
    area_sqm: Optional[float] = Field(None, gt=0)
    price_daily: Optional[float] = Field(None, gt=0)
    price_weekly: Optional[float] = Field(None, gt=0)
    price_monthly: Optional[float] = Field(None, gt=0)
    address: Optional[str] = None
    city: Optional[str] = None
    neighborhood: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    furnished: Optional[bool] = None
    has_parking: Optional[bool] = None
    has_pool: Optional[bool] = None
    has_garden: Optional[bool] = None
    has_balcony: Optional[bool] = None
    has_elevator: Optional[bool] = None
    has_security: Optional[bool] = None
    has_generator: Optional[bool] = None
    has_water_tank: Optional[bool] = None
    has_wifi: Optional[bool] = None
    has_ac: Optional[bool] = None
    rules: Optional[str] = None
    photo_1: Optional[str] = None
    photo_2: Optional[str] = None
    photo_3: Optional[str] = None
    photo_4: Optional[str] = None
    photo_5: Optional[str] = None
    photo_6: Optional[str] = None
    photo_7: Optional[str] = None
    created_at: Optional[datetime] = None


class PropertiesResponse(BaseModel):
    id: str
    user_id: str
    title: str
    description: Optional[str] = None
    property_type: str
    status: str
    rental_type: Optional[str] = None
    bedrooms: Optional[int] = None
    living_rooms: Optional[int] = None
    bathrooms: Optional[int] = None
    toilets: Optional[int] = None
    floor: Optional[int] = None
    area_sqm: Optional[float] = None
    price_daily: Optional[float] = None
    price_weekly: Optional[float] = None
    price_monthly: Optional[float] = None
    address: Optional[str] = None
    city: str
    neighborhood: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    furnished: Optional[bool] = None
    has_parking: Optional[bool] = None
    has_pool: Optional[bool] = None
    has_garden: Optional[bool] = None
    has_balcony: Optional[bool] = None
    has_elevator: Optional[bool] = None
    has_security: Optional[bool] = None
    has_generator: Optional[bool] = None
    has_water_tank: Optional[bool] = None
    has_wifi: Optional[bool] = None
    has_ac: Optional[bool] = None
    rules: Optional[str] = None
    photo_1: Optional[str] = None
    photo_2: Optional[str] = None
    photo_3: Optional[str] = None
    photo_4: Optional[str] = None
    photo_5: Optional[str] = None
    photo_6: Optional[str] = None
    photo_7: Optional[str] = None
    views_count: Optional[int] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PropertiesListResponse(BaseModel):
    items: List[PropertiesResponse]
    total: int
    skip: int
    limit: int


class PropertiesBatchCreateRequest(BaseModel):
    items: List[PropertiesData]


class PropertiesBatchUpdateItem(BaseModel):
    id: str
    updates: PropertiesUpdateData


class PropertiesBatchUpdateRequest(BaseModel):
    items: List[PropertiesBatchUpdateItem]


class PropertiesBatchDeleteRequest(BaseModel):
    ids: List[str]


def _parse_query(query: Optional[str]) -> Optional[dict]:
    if not query:
        return None
    try:
        raw = json.loads(query)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid query JSON format")
    return {k: v for k, v in raw.items() if k in _ALLOWED_QUERY_FIELDS} or None


@router.get("", response_model=PropertiesListResponse)
async def query_properties(
    query: str = Query(None),
    sort: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
    try:
        return await service.get_list(skip=skip, limit=limit, query_dict=_parse_query(query), sort=sort, user_id=str(current_user.id))
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error querying properties: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/all", response_model=PropertiesListResponse)
async def query_properties_all(
    query: str = Query(None),
    sort: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
    try:
        return await service.get_list(skip=skip, limit=limit, query_dict=_parse_query(query), sort=sort)
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error querying all properties: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/{id}", response_model=PropertiesResponse)
async def get_property(
    id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
    try:
        result = await service.get_by_id(id, user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=404, detail="Property not found")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error fetching property %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("", response_model=PropertiesResponse, status_code=201)
async def create_property(
    data: PropertiesData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
    try:
        result = await service.create(data.model_dump(), user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=400, detail="Failed to create property")
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Error creating property: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("/batch", response_model=List[PropertiesResponse], status_code=201)
async def create_properties_batch(
    request: PropertiesBatchCreateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
    results = []
    try:
        for item_data in request.items:
            result = await service.create(item_data.model_dump(), user_id=str(current_user.id))
            if result:
                results.append(result)
        return results
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch create properties: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch create failed")


@router.put("/batch", response_model=List[PropertiesResponse])
async def update_properties_batch(
    request: PropertiesBatchUpdateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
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
        logger.error("Error in batch update properties: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch update failed")


@router.put("/{id}", response_model=PropertiesResponse)
async def update_property(
    id: str,
    data: PropertiesUpdateData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
    try:
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        result = await service.update(id, update_dict, user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=404, detail="Property not found")
        return result
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Error updating property %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.delete("/batch")
async def delete_properties_batch(
    request: PropertiesBatchDeleteRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
    deleted_count = 0
    try:
        for item_id in request.ids:
            if await service.delete(item_id, user_id=str(current_user.id)):
                deleted_count += 1
        return {"message": f"Successfully deleted {deleted_count} properties", "deleted_count": deleted_count}
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch delete properties: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch delete failed")


@router.delete("/{id}")
async def delete_property(
    id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = PropertiesService(db)
    try:
        if not await service.delete(id, user_id=str(current_user.id)):
            raise HTTPException(status_code=404, detail="Property not found")
        return {"message": "Property deleted successfully", "id": id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error deleting property %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")
