import { JobView } from "@/lib/types";

export const sampleJob: JobView = {
  id: "job_demo_001",
  projectName: "Marketing Landing Page",
  figmaUrl: "https://www.figma.com/file/example/landing-page",
  status: "running",
  overallProgress: 68,
  activeAgent: "FrontendBuilderAgent",
  message: "Generating app structure, tokens, and reusable sections",
  categories: [
    { key: "fonts", label: "Font Details", progress: 100, weight: 20, color: "#9B5DE5", icon: "Type", status: "completed" },
    { key: "images", label: "Images", progress: 78, weight: 20, color: "#F15BB5", icon: "Image", status: "running" },
    { key: "components", label: "Components", progress: 64, weight: 25, color: "#00BBF9", icon: "Blocks", status: "running" },
    { key: "layout", label: "Layout", progress: 72, weight: 20, color: "#00F5D4", icon: "Layout", status: "running" },
    { key: "other", label: "Other", progress: 40, weight: 15, color: "#FEE440", icon: "Sparkles", status: "running" },
  ],
  events: [
    {
      id: "evt_1",
      agentName: "FigmaFetchAgent",
      message: "Fetched page tree, frame hierarchy, and style definitions",
      progress: 15,
      color: "#FEE440",
    },
    {
      id: "evt_2",
      agentName: "TypographyAgent",
      message: "Mapped text styles into frontend tokens",
      progress: 100,
      color: "#9B5DE5",
    },
    {
      id: "evt_3",
      agentName: "ImageAssetAgent",
      message: "Cataloging exportable assets and usage locations",
      progress: 78,
      color: "#F15BB5",
      warning: "Two decorative layers need export settings in Figma.",
    },
    {
      id: "evt_4",
      agentName: "FrontendBuilderAgent",
      message: "Generating reusable sections and page layout scaffold",
      progress: 64,
      color: "#00BBF9",
    },
  ],
};

