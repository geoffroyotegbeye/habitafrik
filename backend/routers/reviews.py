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
from services.reviews import ReviewsService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/entities/reviews", tags=["reviews"])

_ALLOWED_QUERY_FIELDS = {"property_id", "rating", "created_at"}


class ReviewsData(BaseModel):
    property_id: str
    reviewer_name: str = None
    rating: int = Field(..., ge=1, le=5)
    comment: str = None
    created_at: Optional[datetime] = None


class ReviewsUpdateData(BaseModel):
    property_id: Optional[str] = None
    reviewer_name: Optional[str] = None
    rating: Optional[int] = Field(None, ge=1, le=5)
    comment: Optional[str] = None
    created_at: Optional[datetime] = None


class ReviewsResponse(BaseModel):
    id: str
    user_id: str
    property_id: str
    reviewer_name: Optional[str] = None
    rating: int
    comment: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ReviewsListResponse(BaseModel):
    items: List[ReviewsResponse]
    total: int
    skip: int
    limit: int


class ReviewsBatchCreateRequest(BaseModel):
    items: List[ReviewsData]


class ReviewsBatchUpdateItem(BaseModel):
    id: str
    updates: ReviewsUpdateData


class ReviewsBatchUpdateRequest(BaseModel):
    items: List[ReviewsBatchUpdateItem]


class ReviewsBatchDeleteRequest(BaseModel):
    ids: List[str]


def _parse_query(query: Optional[str]) -> Optional[dict]:
    if not query:
        return None
    try:
        raw = json.loads(query)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid query JSON format")
    return {k: v for k, v in raw.items() if k in _ALLOWED_QUERY_FIELDS} or None


@router.get("", response_model=ReviewsListResponse)
async def query_reviews(
    query: str = Query(None),
    sort: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ReviewsService(db)
    try:
        return await service.get_list(skip=skip, limit=limit, query_dict=_parse_query(query), sort=sort, user_id=str(current_user.id))
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error querying reviews: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/all", response_model=ReviewsListResponse)
async def query_reviews_all(
    query: str = Query(None),
    sort: str = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Liste toutes les reviews (authentification requise)."""
    service = ReviewsService(db)
    try:
        return await service.get_list(skip=skip, limit=limit, query_dict=_parse_query(query), sort=sort)
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error querying all reviews: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/{id}", response_model=ReviewsResponse)
async def get_review(
    id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ReviewsService(db)
    try:
        result = await service.get_by_id(id, user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=404, detail="Review not found")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error fetching review %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("", response_model=ReviewsResponse, status_code=201)
async def create_review(
    data: ReviewsData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ReviewsService(db)
    try:
        result = await service.create(data.model_dump(), user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=400, detail="Failed to create review")
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Error creating review: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("/batch", response_model=List[ReviewsResponse], status_code=201)
async def create_reviews_batch(
    request: ReviewsBatchCreateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ReviewsService(db)
    results = []
    try:
        for item_data in request.items:
            result = await service.create(item_data.model_dump(), user_id=str(current_user.id))
            if result:
                results.append(result)
        return results
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch create reviews: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch create failed")


@router.put("/batch", response_model=List[ReviewsResponse])
async def update_reviews_batch(
    request: ReviewsBatchUpdateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ReviewsService(db)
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
        logger.error("Error in batch update reviews: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch update failed")


@router.put("/{id}", response_model=ReviewsResponse)
async def update_review(
    id: str,
    data: ReviewsUpdateData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ReviewsService(db)
    try:
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        result = await service.update(id, update_dict, user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=404, detail="Review not found")
        return result
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Error updating review %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.delete("/batch")
async def delete_reviews_batch(
    request: ReviewsBatchDeleteRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ReviewsService(db)
    deleted_count = 0
    try:
        for item_id in request.ids:
            if await service.delete(item_id, user_id=str(current_user.id)):
                deleted_count += 1
        return {"message": f"Successfully deleted {deleted_count} reviews", "deleted_count": deleted_count}
    except Exception as e:
        await db.rollback()
        logger.error("Error in batch delete reviews: %s", str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Batch delete failed")


@router.delete("/{id}")
async def delete_review(
    id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ReviewsService(db)
    try:
        if not await service.delete(id, user_id=str(current_user.id)):
            raise HTTPException(status_code=404, detail="Review not found")
        return {"message": "Review deleted successfully", "id": id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error deleting review %s: %s", id, str(e), exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")
