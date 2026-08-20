import { env } from "cloudflare:workers";
import { chatGPTSignOutPath, requireChatGPTUser } from "../chatgpt-auth";

export const dynamic = "force-dynamic";

type CountRow = {
  total: number;
  before_count: number;
  after_count: number;
  matched_count: number;
};

type CohortRow = {
  cohort: string;
  count: number;
};

export default async function AdminPage() {
  const user = await requireChatGPTUser("/admin");
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const isAdmin = adminEmail && user.email.toLowerCase() === adminEmail;

  if (!isAdmin) {
    return (
      <main className="admin-page">
        <div className="admin-shell access-denied">
          <p className="eyebrow">Teacher dashboard</p>
          <h1>Access denied</h1>
          <p>This page can only be opened by the survey owner.</p>
          <a className="secondary admin-link" href={chatGPTSignOutPath("/admin")}>
            Sign out and switch user
          </a>
        </div>
      </main>
    );
  }

  const db = env.DB;
  const counts = await db.prepare(
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN phase = 'before' THEN 1 ELSE 0 END) AS before_count,
      SUM(CASE WHEN phase = 'after' THEN 1 ELSE 0 END) AS after_count,
      COUNT(DISTINCT CASE WHEN participant_code IN (
        SELECT participant_code FROM responses GROUP BY participant_code HAVING COUNT(DISTINCT phase) = 2
      ) THEN participant_code END) AS matched_count
    FROM responses`,
  ).first<CountRow>();

  const cohorts = await db.prepare(
    `SELECT cohort, COUNT(DISTINCT participant_code) AS count
     FROM responses
     GROUP BY cohort
     ORDER BY count DESC, cohort ASC`,
  ).all<CohortRow>();

  return (
    <main className="admin-page">
      <div className="admin-shell">
        <div className="admin-topline">
          <div>
            <p className="eyebrow">Teacher dashboard</p>
            <h1>Responses</h1>
          </div>
          <a className="admin-signout" href={chatGPTSignOutPath("/")}>Sign out</a>
        </div>

        <p className="admin-intro">
          Follow the data collection and download all anonymous responses. The
          CSV file can be opened directly in Excel.
        </p>

        <section className="stat-grid" aria-label="Response overview">
          <article><strong>{counts?.total ?? 0}</strong><span>Total responses</span></article>
          <article><strong>{counts?.before_count ?? 0}</strong><span>Before workshop</span></article>
          <article><strong>{counts?.after_count ?? 0}</strong><span>After workshop</span></article>
          <article><strong>{counts?.matched_count ?? 0}</strong><span>Matched participants</span></article>
        </section>

        <section className="admin-card">
          <div>
            <h2>Download data</h2>
            <p>One row per participant and measurement, including background questions and questions 1–12.</p>
          </div>
          <a className="primary download-button" href="/api/admin/export">
            Download CSV for Excel
          </a>
        </section>

        <section className="admin-card cohort-card">
          <div>
            <h2>Participants by group</h2>
            <p>Number of distinct anonymous participant codes.</p>
          </div>
          {cohorts.results.length ? (
            <ul>
              {cohorts.results.map((row) => (
                <li key={row.cohort}><span>{row.cohort}</span><strong>{row.count}</strong></li>
              ))}
            </ul>
          ) : (
            <p className="empty-state">There are no responses yet.</p>
          )}
        </section>

        <p className="admin-note">
          Student responses do not include a name or email address. The participant
          code is only used to match before and after responses.
        </p>
      </div>
    </main>
  );
}
