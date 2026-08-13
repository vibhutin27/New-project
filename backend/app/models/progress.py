from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class JobStatus(str, Enum):
    queued = "queued"
    running = "running"
    completed = "completed"
    failed = "failed"
    canceled = "canceled"


class CategoryStatus(str, Enum):
    queued = "queued"
    running = "running"
    completed = "completed"
    failed = "failed"


class ProgressCategory(BaseModel):
    key: str
    label: str
    progress: int = 0
    weight: int = 20
    color: str
    icon: str
    status: CategoryStatus = CategoryStatus.queued
    display_order: int


class ProgressEvent(BaseModel):
    id: str = Field(default_factory=lambda: f"evt_{uuid4().hex[:12]}")
    job_id: str
    category_key: str
    agent_name: str
    message: str
    progress: int
    status: CategoryStatus
    warning: str | None = None
    created_at: datetime = Field(default_factory=utcnow)


class JobCreateRequest(BaseModel):
    figma_url: str
    project_name: str
    category_labels: dict[str, str] | None = None
    category_colors: dict[str, str] | None = None
    category_weights: dict[str, int] | None = None


class JobDetailResponse(BaseModel):
    id: str
    project_name: str
    figma_url: str
    status: JobStatus
    overall_progress: int
    active_agent: str | None = None
    message: str
    warnings: list[str] = Field(default_factory=list)
    categories: list[ProgressCategory]
    created_at: datetime
    updated_at: datetime


class JobRecord(JobDetailResponse):
    pass


DEFAULT_CATEGORIES: list[dict[str, str | int]] = [
    {"key": "fonts", "label": "Font Details", "weight": 20, "color": "#9B5DE5", "icon": "Type", "display_order": 1},
    {"key": "images", "label": "Images", "weight": 20, "color": "#F15BB5", "icon": "Image", "display_order": 2},
    {"key": "components", "label": "Components", "weight": 25, "color": "#00BBF9", "icon": "Blocks", "display_order": 3},
    {"key": "layout", "label": "Layout", "weight": 20, "color": "#00F5D4", "icon": "Layout", "display_order": 4},
    {"key": "other", "label": "Other", "weight": 15, "color": "#FEE440", "icon": "Sparkles", "display_order": 5},
]


def build_default_categories(payload: JobCreateRequest) -> list[ProgressCategory]:
    labels = payload.category_labels or {}
    colors = payload.category_colors or {}
    weights = payload.category_weights or {}
    categories: list[ProgressCategory] = []

    for item in DEFAULT_CATEGORIES:
        key = str(item["key"])
        categories.append(
            ProgressCategory(
                key=key,
                label=labels.get(key, str(item["label"])),
                weight=int(weights.get(key, item["weight"])),
                color=colors.get(key, str(item["color"])),
                icon=str(item["icon"]),
                display_order=int(item["display_order"]),
            )
        )

    return categories

