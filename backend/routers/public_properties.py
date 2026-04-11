import json
import logging
from typing import List, Optional
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from models.properties import Properties
from models.reviews import Reviews

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/public", tags=["public"])


class PublicPropertyResponse(BaseModel):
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


class PublicPropertyListResponse(BaseModel):
    items: List[PublicPropertyResponse]
    total: int
    skip: int
    limit: int


class PublicReviewResponse(BaseModel):
    id: str
    property_id: str
    reviewer_name: Optional[str] = None
    rating: int
    comment: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PublicReviewListResponse(BaseModel):
    items: List[PublicReviewResponse]
    total: int


@router.get("/properties", response_model=PublicPropertyListResponse)
async def list_public_properties(
    city: Optional[str] = Query(None),
    neighborhood: Optional[str] = Query(None),
    property_type: Optional[str] = Query(None),
    rental_type: Optional[str] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """List all available properties - no auth required"""
    try:
        query = select(Properties).where(Properties.status == "available")
        count_query = select(func.count(Properties.id)).where(Properties.status == "available")

        if city:
            query = query.where(Properties.city.ilike(f"%{city}%"))
            count_query = count_query.where(Properties.city.ilike(f"%{city}%"))
        if neighborhood:
            query = query.where(Properties.neighborhood.ilike(f"%{neighborhood}%"))
            count_query = count_query.where(Properties.neighborhood.ilike(f"%{neighborhood}%"))
        if property_type:
            query = query.where(Properties.property_type == property_type)
            count_query = count_query.where(Properties.property_type == property_type)
        if rental_type:
            query = query.where(Properties.rental_type == rental_type)
            count_query = count_query.where(Properties.rental_type == rental_type)
        if min_price is not None:
            query = query.where(Properties.price_monthly >= min_price)
            count_query = count_query.where(Properties.price_monthly >= min_price)
        if max_price is not None:
            query = query.where(Properties.price_monthly <= max_price)
            count_query = count_query.where(Properties.price_monthly <= max_price)

        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(Properties.created_at.desc()).offset(skip).limit(limit)
        result = await db.execute(query)
        items = result.scalars().all()

        return {"items": items, "total": total, "skip": skip, "limit": limit}
    except Exception as e:
        logger.error(f"Error listing public properties: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/properties/{property_id}", response_model=PublicPropertyResponse)
async def get_public_property(
    property_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get a single property by ID - no auth required, increments views"""
    try:
        result = await db.execute(select(Properties).where(Properties.id == property_id))
        prop = result.scalar_one_or_none()
        if not prop:
            raise HTTPException(status_code=404, detail="Property not found")

        # Increment views
        prop.views_count = (prop.views_count or 0) + 1
        await db.commit()
        await db.refresh(prop)
        return prop
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting property {property_id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/properties/{property_id}/reviews", response_model=PublicReviewListResponse)
async def get_property_reviews(
    property_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get all reviews for a property - no auth required"""
    try:
        count_result = await db.execute(
            select(func.count(Reviews.id)).where(Reviews.property_id == property_id)
        )
        total = count_result.scalar()

        result = await db.execute(
            select(Reviews)
            .where(Reviews.property_id == property_id)
            .order_by(Reviews.created_at.desc())
        )
        items = result.scalars().all()

        return {"items": items, "total": total}
    except Exception as e:
        logger.error(f"Error getting reviews for property {property_id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))