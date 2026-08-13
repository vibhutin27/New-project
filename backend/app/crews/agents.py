from dataclasses import dataclass


@dataclass(frozen=True)
class AgentDefinition:
    name: str
    role: str
    goal: str


FIGMA_FETCH_AGENT = AgentDefinition(
    name="FigmaFetchAgent",
    role="Figma ingest specialist",
    goal="Read file metadata, nodes, styles, and exportable assets from Figma.",
)

TYPOGRAPHY_AGENT = AgentDefinition(
    name="TypographyAgent",
    role="Typography analyzer",
    goal="Extract font families, weights, sizing tokens, and text semantics.",
)

IMAGE_ASSET_AGENT = AgentDefinition(
    name="ImageAssetAgent",
    role="Asset catalog specialist",
    goal="Build an optimized image manifest and identify export issues.",
)

COMPONENT_AGENT = AgentDefinition(
    name="ComponentAgent",
    role="Component mapper",
    goal="Identify reusable UI patterns and map them into frontend components.",
)

LAYOUT_AGENT = AgentDefinition(
    name="LayoutAgent",
    role="Layout analyst",
    goal="Translate frame structure and auto-layout patterns into page specs.",
)

FRONTEND_BUILDER_AGENT = AgentDefinition(
    name="FrontendBuilderAgent",
    role="Frontend generator",
    goal="Generate frontend files, tokens, and component structures.",
)

REVIEW_AGENT = AgentDefinition(
    name="ReviewAgent",
    role="QA reviewer",
    goal="Flag missing assets, weak responsiveness, and naming inconsistencies.",
)

