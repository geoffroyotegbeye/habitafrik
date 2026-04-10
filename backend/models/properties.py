from core.database import Base
from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String


class Properties(Base):
    __tablename__ = "properties"
    __table_args__ = {"extend_existing": True}

    id = Column(String(36), primary_key=True, index=True, nullable=False)
    user_id = Column(String, nullable=False)

    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    property_type = Column(String, nullable=False)
    status = Column(String, nullable=False)
    rental_type = Column(String, nullable=True)

    bedrooms = Column(Integer, nullable=True)
    living_rooms = Column(Integer, nullable=True)
    bathrooms = Column(Integer, nullable=True)
    toilets = Column(Integer, nullable=True)
    floor = Column(Integer, nullable=True)

    area_sqm = Column(Float, nullable=True)
    price_daily = Column(Float, nullable=True)
    price_weekly = Column(Float, nullable=True)
    price_monthly = Column(Float, nullable=True)

    address = Column(String, nullable=True)
    city = Column(String, nullable=False)
    neighborhood = Column(String, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    furnished = Column(Boolean, nullable=True, default=False)
    has_parking = Column(Boolean, nullable=True, default=False)
    has_pool = Column(Boolean, nullable=True, default=False)
    has_garden = Column(Boolean, nullable=True, default=False)
    has_balcony = Column(Boolean, nullable=True, default=False)
    has_elevator = Column(Boolean, nullable=True, default=False)
    has_security = Column(Boolean, nullable=True, default=False)
    has_generator = Column(Boolean, nullable=True, default=False)
    has_water_tank = Column(Boolean, nullable=True, default=False)
    has_wifi = Column(Boolean, nullable=True, default=False)
    has_ac = Column(Boolean, nullable=True, default=False)

    rules = Column(String, nullable=True)

    photo_1 = Column(String, nullable=True)
    photo_2 = Column(String, nullable=True)
    photo_3 = Column(String, nullable=True)
    photo_4 = Column(String, nullable=True)
    photo_5 = Column(String, nullable=True)
    photo_6 = Column(String, nullable=True)
    photo_7 = Column(String, nullable=True)

    views_count = Column(Integer, nullable=True, default=0)
    created_at = Column(DateTime(timezone=True), nullable=True)