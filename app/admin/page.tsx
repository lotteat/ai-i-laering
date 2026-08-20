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
          <p className="eyebrow">Lærerside</p>
          <h1>Ingen adgang</h1>
          <p>Denne side kan kun åbnes af spørgeskemaets ejer.</p>
          <a className="secondary admin-link" href={chatGPTSignOutPath("/admin")}>
            Log ud og skift bruger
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
            <p className="eyebrow">Lærerside</p>
            <h1>Besvarelser</h1>
          </div>
          <a className="admin-signout" href={chatGPTSignOutPath("/")}>Log ud</a>
        </div>

        <p className="admin-intro">
          Her kan du følge dataindsamlingen og hente alle anonyme svar. CSV-filen
          kan åbnes direkte i Excel.
        </p>

        <section className="stat-grid" aria-label="Oversigt over svar">
          <article><strong>{counts?.total ?? 0}</strong><span>Svar i alt</span></article>
          <article><strong>{counts?.before_count ?? 0}</strong><span>Før workshop</span></article>
          <article><strong>{counts?.after_count ?? 0}</strong><span>Efter workshop</span></article>
          <article><strong>{counts?.matched_count ?? 0}</strong><span>Matchede deltagere</span></article>
        </section>

        <section className="admin-card">
          <div>
            <h2>Hent data</h2>
            <p>Én række pr. deltager og måling med spørgsmål 1–10 og refleksioner.</p>
          </div>
          <a className="primary download-button" href="/api/admin/export">
            Download CSV til Excel
          </a>
        </section>

        <section className="admin-card cohort-card">
          <div>
            <h2>Deltagere efter gruppe</h2>
            <p>Antal forskellige anonyme deltagerkoder.</p>
          </div>
          {cohorts.results.length ? (
            <ul>
              {cohorts.results.map((row) => (
                <li key={row.cohort}><span>{row.cohort}</span><strong>{row.count}</strong></li>
              ))}
            </ul>
          ) : (
            <p className="empty-state">Der er endnu ingen besvarelser.</p>
          )}
        </section>

        <p className="admin-note">
          Elevsvar indeholder ikke navn eller e-mail. Deltagerkoden bruges kun til
          at koble før- og eftersvar.
        </p>
      </div>
    </main>
  );
}
