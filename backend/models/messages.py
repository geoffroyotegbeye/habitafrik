from core.database import Base
from sqlalchemy import Boolean, Column, DateTime, String


class Messages(Base):
    __tablename__ = "messages"
    __table_args__ = {"extend_existing": True}

    id = Column(String(36), primary_key=True, index=True, nullable=False)
    user_id = Column(String, nullable=False)
    property_id = Column(String(36), nullable=False)
    sender_id = Column(String, nullable=False)
    receiver_id = Column(String, nullable=False)
    content = Column(String, nullable=False)
    is_read = Column(Boolean, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=True)