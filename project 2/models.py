from sqlalchemy import Column, Integer, String, Float, ForeignKey
from database import Base

class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)


class AITool(Base):
    __tablename__ = "ai_tools"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    use_case = Column(String)
    category = Column(String)
    pricing_type = Column(String)
    rating = Column(Float, default=0.0)


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    tool_id = Column(Integer, ForeignKey("ai_tools.id"))
    user_rating = Column(Integer)
    comment = Column(String)
    status = Column(String, default="pending")