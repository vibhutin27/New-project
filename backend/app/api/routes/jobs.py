import asyncio

from fastapi import APIRouter, HTTPException

from app.crews.flow import run_mock_generation_flow
from app.models.progress import JobCreateRequest, JobDetailResponse
from app.services.job_store import job_store


router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.post("", response_model=JobDetailResponse)
async def create_job(payload: JobCreateRequest) -> JobDetailResponse:
    job = job_store.create_job(payload)
    asyncio.create_task(run_mock_generation_flow(job.id))
    return job


@router.get("/{job_id}", response_model=JobDetailResponse)
async def get_job(job_id: str) -> JobDetailResponse:
    job = job_store.get_job(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.get("/{job_id}/events")
async def get_job_events(job_id: str) -> list[dict]:
    events = job_store.list_events(job_id)
    if events is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return [event.model_dump(mode="json") for event in events]

