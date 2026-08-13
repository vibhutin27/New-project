from __future__ import annotations

from copy import deepcopy
from threading import Lock
from uuid import uuid4

from app.models.progress import (
    CategoryStatus,
    JobCreateRequest,
    JobDetailResponse,
    JobRecord,
    JobStatus,
    ProgressCategory,
    ProgressEvent,
    build_default_categories,
    utcnow,
)


class JobStore:
    def __init__(self) -> None:
        self._jobs: dict[str, JobRecord] = {}
        self._events: dict[str, list[ProgressEvent]] = {}
        self._lock = Lock()

    def create_job(self, payload: JobCreateRequest) -> JobDetailResponse:
        with self._lock:
            job_id = f"job_{uuid4().hex[:12]}"
            now = utcnow()
            job = JobRecord(
                id=job_id,
                project_name=payload.project_name,
                figma_url=payload.figma_url,
                status=JobStatus.queued,
                overall_progress=0,
                active_agent=None,
                message="Job queued",
                warnings=[],
                categories=build_default_categories(payload),
                created_at=now,
                updated_at=now,
            )
            self._jobs[job_id] = job
            self._events[job_id] = []
            return JobDetailResponse(**job.model_dump())

    def get_job(self, job_id: str) -> JobDetailResponse | None:
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None:
                return None
            return JobDetailResponse(**job.model_dump())

    def list_events(self, job_id: str) -> list[ProgressEvent] | None:
        with self._lock:
            if job_id not in self._events:
                return None
            return deepcopy(self._events[job_id])

    def start_job(self, job_id: str, agent_name: str, message: str) -> None:
        with self._lock:
            job = self._require_job(job_id)
            job.status = JobStatus.running
            job.active_agent = agent_name
            job.message = message
            job.updated_at = utcnow()

    def advance_category(
        self,
        job_id: str,
        category_key: str,
        progress: int,
        status: str,
        agent_name: str,
        message: str,
        warning: str | None = None,
    ) -> None:
        with self._lock:
            job = self._require_job(job_id)
            category = self._require_category(job.categories, category_key)
            category.progress = min(max(progress, 0), 100)
            category.status = CategoryStatus(status)
            job.status = JobStatus.running
            job.active_agent = agent_name
            job.message = message
            if warning and warning not in job.warnings:
                job.warnings.append(warning)

            job.overall_progress = self._calculate_overall_progress(job.categories)
            job.updated_at = utcnow()
            self._events[job_id].append(
                ProgressEvent(
                    job_id=job_id,
                    category_key=category_key,
                    agent_name=agent_name,
                    message=message,
                    progress=category.progress,
                    status=category.status,
                    warning=warning,
                )
            )

    def complete_job(self, job_id: str, agent_name: str, message: str) -> None:
        with self._lock:
            job = self._require_job(job_id)
            job.status = JobStatus.completed
            job.active_agent = agent_name
            job.message = message
            job.overall_progress = 100
            job.updated_at = utcnow()

    def _calculate_overall_progress(self, categories: list[ProgressCategory]) -> int:
        total_weight = sum(category.weight for category in categories) or 1
        weighted = sum(category.progress * category.weight for category in categories)
        return round(weighted / total_weight)

    def _require_job(self, job_id: str) -> JobRecord:
        job = self._jobs.get(job_id)
        if job is None:
            raise KeyError(f"Unknown job: {job_id}")
        return job

    def _require_category(self, categories: list[ProgressCategory], category_key: str) -> ProgressCategory:
        for category in categories:
            if category.key == category_key:
                return category
        raise KeyError(f"Unknown category: {category_key}")


job_store = JobStore()

