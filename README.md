# Figma Crew Builder

This repository now contains the first scaffold for a CrewAI-powered system that turns Figma designs into frontend builds while exposing customizable background progress.

## Structure

```text
backend/   FastAPI API, mock job runner, CrewAI agent skeletons
frontend/  Next.js dashboard scaffold for progress and project status
shared/    Shared contract notes for progress payloads
```

## Current V1 behavior

- Create a backend job from a Figma URL
- Simulate CrewAI workflow stages
- Track progress for fonts, images, components, layout, and other
- Render a frontend dashboard showing customizable category progress

## Next implementation steps

1. Replace the mock flow with real CrewAI task execution.
2. Add Figma API integration and normalized design extraction.
3. Connect the frontend to the backend with polling or WebSockets.
4. Generate real frontend artifacts into a target output directory.

