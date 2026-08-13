# CrewAI + Figma Frontend Builder Architecture

## Goal

Build an AI-assisted system that reads a Figma design, extracts design intelligence, generates a frontend application, and shows fully customizable background progress across:

- Font details
- Images
- Components
- Layout
- Other design metadata

This project is currently greenfield, so the architecture below assumes a fresh implementation.

## Recommended Product Scope

### Primary objectives

1. Connect to Figma and fetch file/frame/design-token data.
2. Transform Figma design data into structured frontend specifications.
3. Use CrewAI agents to coordinate extraction, validation, generation, and review.
4. Generate a frontend codebase from approved design specs.
5. Track long-running work in the background with customizable progress categories and statuses.

### Non-goals for V1

- Perfect 1:1 pixel parity for every advanced Figma effect
- Full multi-framework code generation
- Automatic production deployment
- Realtime collaborative editing inside Figma

## High-Level Architecture

```mermaid
flowchart LR
    A["User / Admin UI"] --> B["Frontend App"]
    B --> C["Backend API"]
    C --> D["CrewAI Orchestrator"]
    D --> E["Figma Fetch Agent"]
    D --> F["Design Analysis Agent"]
    D --> G["Component Mapping Agent"]
    D --> H["Frontend Generation Agent"]
    D --> I["QA / Review Agent"]
    C --> J["Job Queue"]
    J --> D
    C --> K["Progress Store"]
    C --> L["Project DB"]
    E --> M["Figma API"]
    H --> N["Generated Frontend Project"]
    B <-->|poll / websocket| K
```

## Suggested Tech Stack

### Frontend

- Next.js 15
- React
- TypeScript
- Tailwind CSS or CSS variables + modular styling
- Zustand or Redux Toolkit for job/progress state
- Recharts or custom progress visualization components

### Backend

- Python 3.11+
- FastAPI
- CrewAI
- Pydantic
- Celery or RQ for async jobs
- Redis for queue + transient progress events
- PostgreSQL for persistent project/job metadata

### Integrations

- Figma REST API
- Optional asset pipeline for downloading/exporting images

## Core System Modules

## 1. Figma Ingestion Module

### Responsibilities

- Accept Figma file URL or file key
- Fetch pages, frames, nodes, styles, components, and assets
- Normalize raw Figma JSON into internal models

### Outputs

- `design_file`
- `design_nodes`
- `design_tokens`
- `asset_manifest`
- `component_inventory`

## 2. Design Intelligence Layer

### Responsibilities

- Parse typography tokens
- Detect color and spacing systems
- Infer layout structure
- Group reusable components
- Flag missing or ambiguous design data

### Outputs

- `font_details.json`
- `images_manifest.json`
- `layout_map.json`
- `component_map.json`
- `design_summary.json`

## 3. CrewAI Orchestration Layer

CrewAI should coordinate specialized agents instead of using one general-purpose agent.

### Recommended agents

#### `FigmaFetchAgent`

- Reads Figma input
- Pulls nodes, styles, and asset references
- Validates API response completeness

#### `TypographyAgent`

- Extracts font families, weights, sizes, line heights, letter spacing
- Maps raw Figma text styles to frontend tokens

#### `ImageAssetAgent`

- Finds image assets, exportable nodes, naming, and usage locations
- Creates an optimized asset manifest

#### `ComponentAgent`

- Detects reusable patterns
- Maps Figma components to frontend components
- Suggests atomic design grouping

#### `LayoutAgent`

- Converts frame hierarchy and auto-layout patterns into page/layout specs
- Identifies grids, spacing, responsive behavior

#### `FrontendBuilderAgent`

- Generates pages, components, styles, tokens, and asset references
- Applies the target frontend framework conventions

#### `ReviewAgent`

- Checks structural quality
- Flags missing assets, inconsistent tokens, weak responsiveness, and naming issues

#### `ProgressAgent`

- Updates job stage progress continuously
- Publishes category-level and task-level status

## 4. Background Progress System

This is a key requirement and should be treated as a first-class module.

### Why it matters

Figma-to-code generation is a long-running workflow. Users need visibility into what is happening, what is complete, and what needs attention.

### Progress categories

- Fonts
- Images
- Components
- Layout
- Other

### Progress model

Each job should maintain:

- Overall status: `queued | running | completed | failed | canceled`
- Overall percentage: `0-100`
- Per-category percentage
- Per-task status
- Current active agent
- Human-readable activity message
- Errors and warnings
- Timestamps

### Example progress payload

```json
{
  "jobId": "job_123",
  "status": "running",
  "overallProgress": 58,
  "activeAgent": "ComponentAgent",
  "message": "Mapping reusable card and navbar patterns",
  "categories": {
    "fonts": { "progress": 100, "status": "completed" },
    "images": { "progress": 65, "status": "running" },
    "components": { "progress": 55, "status": "running" },
    "layout": { "progress": 40, "status": "running" },
    "other": { "progress": 20, "status": "running" }
  },
  "warnings": [
    "Two image layers have no export settings"
  ]
}
```

### Customization requirements

The progress UI should be fully customizable by admin or product configuration:

- Rename categories
- Reorder categories
- Assign colors
- Assign icons
- Set weights for overall progress calculation
- Choose compact, detailed, or timeline view
- Show or hide warnings
- Enable polling or websocket mode

### Recommended data model

#### `jobs`

- `id`
- `project_id`
- `status`
- `overall_progress`
- `current_agent`
- `current_message`
- `created_at`
- `updated_at`

#### `job_progress_categories`

- `id`
- `job_id`
- `key`
- `label`
- `weight`
- `progress`
- `status`
- `display_order`
- `color`
- `icon`

#### `job_progress_events`

- `id`
- `job_id`
- `category_key`
- `agent_name`
- `message`
- `progress`
- `status`
- `meta_json`
- `created_at`

## 5. Frontend Generation Module

### Main output structure

Recommended output folders for generated frontend:

```text
frontend/
  src/
    app/
    components/
    features/
    lib/
    styles/
    generated/
      tokens/
      assets/
      pages/
      components/
```

### Generation responsibilities

- Create design tokens from Figma styles
- Generate page layouts from frame structure
- Build reusable components from repeated node patterns
- Wire image assets and typography configuration
- Produce responsive behavior recommendations

## API Design

### Suggested endpoints

- `POST /api/projects`
- `POST /api/jobs/start`
- `GET /api/jobs/:id`
- `GET /api/jobs/:id/progress`
- `GET /api/jobs/:id/events`
- `POST /api/jobs/:id/cancel`
- `GET /api/projects/:id/generated-code`

### Realtime delivery

Recommended:

- WebSocket for live progress
- HTTP polling fallback every 2 to 5 seconds

## Suggested Workflow

### Step 1. User submits a Figma URL

Backend creates a project and job record.

### Step 2. Queue job for CrewAI

The orchestrator schedules the main pipeline.

### Step 3. Agents execute by phase

- Fetch design
- Extract fonts
- Extract images
- Infer components
- Infer layout
- Generate frontend
- Review output

### Step 4. Progress updates are emitted

Each agent pushes category progress events into Redis and persists milestones into PostgreSQL.

### Step 5. Frontend dashboard displays status

User sees:

- overall job progress
- category progress
- active agent
- logs / warnings
- generated preview links

## Recommended CrewAI Task Graph

```text
Project Intake
  -> Figma Fetch
  -> Typography Extraction
  -> Asset Extraction
  -> Component Discovery
  -> Layout Analysis
  -> Frontend Generation
  -> Review and Validation
  -> Final Packaging
```

### Parallelization advice

Run these in parallel where possible:

- Typography Extraction
- Asset Extraction
- Component Discovery
- Layout Analysis

Then merge outputs for generation.

## Suggested Repository Structure

```text
backend/
  app/
    api/
    core/
    db/
    models/
    schemas/
    services/
    workers/
    crews/
      agents/
      tasks/
      flows/
frontend/
  src/
    app/
    components/
    features/
      jobs/
      progress/
      projects/
    lib/
    styles/
shared/
  contracts/
docs/
```

## V1 Architecture Decisions

### Recommended framework choice

- Frontend target: Next.js + TypeScript
- Backend orchestration: FastAPI + CrewAI
- Queue: Redis + Celery
- Persistence: PostgreSQL

### Why this is a good fit

- CrewAI is strong for role-based multi-agent workflows
- FastAPI works well with async job APIs
- Next.js is a strong target for generated frontend output
- Redis makes progress streaming straightforward

## Delivery Plan

### Phase 1. Foundation

- Create backend service
- Create frontend dashboard
- Set up Figma API auth
- Define job/progress schema

### Phase 2. CrewAI pipeline

- Implement fetch, font, image, component, and layout agents
- Add orchestration flow
- Persist progress events

### Phase 3. Frontend code generation

- Generate tokens, layouts, and components
- Store generated project artifacts

### Phase 4. Review and polish

- Add QA agent
- Improve responsive rules
- Add progress customization UI

## Risks and Mitigations

### Risk: Figma files vary heavily in quality

Mitigation:

- add validation rules
- surface missing naming/export warnings
- support manual overrides

### Risk: generated UI may not exactly match design

Mitigation:

- create design tokens first
- use review pass
- support component-level regeneration

### Risk: long-running jobs feel opaque

Mitigation:

- detailed progress events
- category-level progress
- active agent display
- event timeline UI

## Recommended First Build Sprint

### Sprint goal

Deliver one working pipeline that:

1. Accepts a Figma URL
2. Extracts typography, images, components, and layout
3. Displays live customizable progress
4. Produces a first-pass frontend code output

### First sprint deliverables

- Figma ingestion API
- CrewAI agent definitions
- background job runner
- progress event schema
- frontend progress dashboard
- generated output storage structure

## Suggested Next Implementation Step

Start by scaffolding:

1. `backend/` FastAPI app
2. `frontend/` Next.js dashboard
3. shared progress contract
4. CrewAI agent/task skeletons

That gives a stable foundation before building the full Figma-to-code intelligence layer.
