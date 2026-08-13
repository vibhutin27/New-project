export type CategoryStatus = "queued" | "running" | "completed" | "failed";
export type JobStatus = "queued" | "running" | "completed" | "failed" | "canceled";

export type ProgressCategory = {
  key: string;
  label: string;
  progress: number;
  weight: number;
  color: string;
  icon: string;
  status: CategoryStatus;
};

export type ProgressEvent = {
  id: string;
  agentName: string;
  message: string;
  progress: number;
  color: string;
  warning?: string;
};

export type JobView = {
  id: string;
  projectName: string;
  figmaUrl: string;
  status: JobStatus;
  overallProgress: number;
  activeAgent: string;
  message: string;
  categories: ProgressCategory[];
  events: ProgressEvent[];
};

