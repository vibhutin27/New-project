import { CategoryCard } from "@/components/category-card";
import { JobView } from "@/lib/types";

export function ProgressDashboard({ job }: { job: JobView }) {
  return (
    <>
      <section className="panel section-card">
        <div className="section-head">
          <div>
            <h2>Background Progress</h2>
            <p>Customizable stages for the full Figma-to-frontend workflow.</p>
          </div>
          <span className="status-pill">{job.overallProgress}% overall</span>
        </div>

        <div className="progress-bar" style={{ height: 18 }}>
          <div
            className="progress-fill"
            style={{
              width: `${job.overallProgress}%`,
              background: "linear-gradient(90deg, #0f766e 0%, #14b8a6 50%, #f59e0b 100%)",
            }}
          />
        </div>

        <div className="category-grid" style={{ marginTop: 20 }}>
          {job.categories.map((category) => (
            <CategoryCard key={category.key} category={category} />
          ))}
        </div>
      </section>

      <section className="panel section-card">
        <div className="section-head">
          <div>
            <h3>Activity Timeline</h3>
            <p>Each CrewAI stage can publish a message, progress delta, and warning.</p>
          </div>
        </div>

        <div className="timeline">
          {job.events.map((event) => (
            <div className="timeline-row" key={event.id}>
              <span className="dot" style={{ background: event.color }} />
              <div className="timeline-copy">
                <strong>{event.agentName}</strong>
                <span>{event.message}</span>
                {event.warning ? <span style={{ display: "block", marginTop: 4 }}>Warning: {event.warning}</span> : null}
              </div>
              <div className="small-copy">{event.progress}%</div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel section-card">
        <div className="section-head">
          <div>
            <h3>Customization Surface</h3>
            <p>The dashboard is structured so these controls can move into admin settings next.</p>
          </div>
        </div>

        <div className="config-grid">
          <article className="config-card">
            <h4>Category naming</h4>
            <p>Replace default labels like Font Details or Other with terminology your team already uses.</p>
          </article>
          <article className="config-card">
            <h4>Weights and priorities</h4>
            <p>Control how much each category influences overall progress, especially when components matter more than images.</p>
          </article>
          <article className="config-card">
            <h4>Color and icon mapping</h4>
            <p>Align progress visuals with brand colors or semantic stage colors for faster scanning.</p>
          </article>
          <article className="config-card">
            <h4>Delivery mode</h4>
            <p>Keep mock polling now, then switch to WebSockets or server events once the backend job runner is connected.</p>
          </article>
        </div>
      </section>
    </>
  );
}

