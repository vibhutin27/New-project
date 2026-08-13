import { ProgressDashboard } from "@/components/progress-dashboard";
import { sampleJob } from "@/lib/mock-data";

export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="hero">
        <div className="panel hero-card">
          <span className="eyebrow">CrewAI + Figma + Frontend</span>
          <h1>Build the design pipeline before the design pipeline builds you.</h1>
          <p>
            This V1 scaffold turns your architecture into a working product shell: a backend job pipeline,
            a CrewAI agent map, and a frontend dashboard that makes long-running design-to-code progress
            visible and customizable.
          </p>

          <div className="hero-metrics">
            <div className="metric-card">
              <strong>6</strong>
              <span>specialized agents in the mock workflow</span>
            </div>
            <div className="metric-card">
              <strong>5</strong>
              <span>progress categories that can be relabeled or recolored</span>
            </div>
            <div className="metric-card">
              <strong>1</strong>
              <span>end-to-end scaffold ready for real Figma integration</span>
            </div>
          </div>
        </div>

        <aside className="panel hero-card">
          <div className="section-head">
            <div>
              <h2>Project Snapshot</h2>
              <p>{sampleJob.projectName}</p>
            </div>
            <span className="status-pill">{sampleJob.status}</span>
          </div>

          <div className="stack">
            <div>
              <div className="small-copy">Current agent</div>
              <strong>{sampleJob.activeAgent}</strong>
            </div>
            <div>
              <div className="small-copy">Figma source</div>
              <strong>{sampleJob.figmaUrl}</strong>
            </div>
            <div>
              <div className="small-copy">Current activity</div>
              <strong>{sampleJob.message}</strong>
            </div>
          </div>
        </aside>
      </section>

      <div className="stack">
        <ProgressDashboard job={sampleJob} />
      </div>
    </main>
  );
}

