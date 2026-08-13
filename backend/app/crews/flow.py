import asyncio

from app.crews.agents import (
    COMPONENT_AGENT,
    FIGMA_FETCH_AGENT,
    FRONTEND_BUILDER_AGENT,
    IMAGE_ASSET_AGENT,
    LAYOUT_AGENT,
    REVIEW_AGENT,
    TYPOGRAPHY_AGENT,
)
from app.services.job_store import job_store


async def run_mock_generation_flow(job_id: str) -> None:
    job_store.start_job(job_id, agent_name=FIGMA_FETCH_AGENT.name, message="Connecting to Figma file")
    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="other",
        progress=15,
        status="running",
        agent_name=FIGMA_FETCH_AGENT.name,
        message="Fetched file metadata and page tree",
    )

    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="fonts",
        progress=55,
        status="running",
        agent_name=TYPOGRAPHY_AGENT.name,
        message="Extracting font families, weights, and text styles",
    )

    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="images",
        progress=45,
        status="running",
        agent_name=IMAGE_ASSET_AGENT.name,
        message="Collecting image nodes and export references",
    )

    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="components",
        progress=60,
        status="running",
        agent_name=COMPONENT_AGENT.name,
        message="Mapping repeated UI patterns into reusable components",
    )

    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="layout",
        progress=70,
        status="running",
        agent_name=LAYOUT_AGENT.name,
        message="Interpreting auto-layout rules and responsive spacing",
    )

    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="fonts",
        progress=100,
        status="completed",
        agent_name=TYPOGRAPHY_AGENT.name,
        message="Typography tokens completed",
    )
    job_store.advance_category(
        job_id,
        category_key="images",
        progress=80,
        status="running",
        agent_name=IMAGE_ASSET_AGENT.name,
        message="Most image assets cataloged; validating export settings",
    )

    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="other",
        progress=55,
        status="running",
        agent_name=FRONTEND_BUILDER_AGENT.name,
        message="Generating app structure, routes, and token files",
    )

    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="components",
        progress=100,
        status="completed",
        agent_name=FRONTEND_BUILDER_AGENT.name,
        message="Core component inventory generated",
    )
    job_store.advance_category(
        job_id,
        category_key="layout",
        progress=100,
        status="completed",
        agent_name=FRONTEND_BUILDER_AGENT.name,
        message="Page layout specs completed",
    )

    await asyncio.sleep(0.5)
    job_store.advance_category(
        job_id,
        category_key="images",
        progress=100,
        status="completed",
        agent_name=REVIEW_AGENT.name,
        message="Asset review completed with export warnings logged",
        warning="Two decorative layers have no export settings in Figma.",
    )
    job_store.advance_category(
        job_id,
        category_key="other",
        progress=100,
        status="completed",
        agent_name=REVIEW_AGENT.name,
        message="Review pass finished and scaffold package prepared",
    )
    job_store.complete_job(job_id, agent_name=REVIEW_AGENT.name, message="Mock generation flow completed")

