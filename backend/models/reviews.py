from core.database import Base
from sqlalchemy import Column, DateTime, Integer, String


class Reviews(Base):
    __tablename__ = "reviews"
    __table_args__ = {"extend_existing": True}

    id = Column(String(36), primary_key=True, index=True, nullable=False)
    user_id = Column(String, nullable=False)
    property_id = Column(String(36), nullable=False)
    reviewer_name = Column(String, nullable=True)
    rating = Column(Integer, nullable=False)
    comment = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=True)