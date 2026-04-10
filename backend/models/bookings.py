from core.database import Base
from sqlalchemy import Column, Date, DateTime, Float, String


class Bookings(Base):
    __tablename__ = "bookings"
    __table_args__ = {"extend_existing": True}

    id = Column(String(36), primary_key=True, index=True, nullable=False)
    user_id = Column(String, nullable=False)
    property_id = Column(String(36), nullable=False)
    owner_id = Column(String, nullable=False)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    status = Column(String, nullable=False)
    message = Column(String, nullable=True)
    total_price = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=True)