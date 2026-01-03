from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum

# ---------------- ENUMS ----------------

class PricingType(str, Enum):
    FREE = "Free"
    PAID = "Paid"
    SUBSCRIPTION = "Subscription"


class ReviewStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class MinRating(int, Enum):
    ONE = 1
    TWO = 2
    THREE = 3
    FOUR = 4
    FIVE = 5

# ---------------- ADMIN ----------------

class AdminCreate(BaseModel):
    username: str
    password: str


class AdminResponse(BaseModel):
    id: int
    username: str

    model_config = {"from_attributes": True}

# ---------------- TOOL ----------------

class ToolCreate(BaseModel):
    name: str
    use_case: str
    category: str                # dynamic category
    pricing_type: PricingType


class ToolResponse(ToolCreate):
    id: int
    rating: float

    model_config = {"from_attributes": True}

# ---------------- REVIEW ----------------

class ReviewCreate(BaseModel):
    tool_id: int
    user_rating: int = Field(ge=1, le=5)
    comment: Optional[str] = None


class ReviewResponse(ReviewCreate):
    id: int
    status: ReviewStatus

    model_config = {"from_attributes": True}
