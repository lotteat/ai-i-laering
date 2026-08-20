import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

type Payload = {
  participantCode?: unknown;
  phase?: unknown;
  cohort?: unknown;
  tools?: unknown;
  toolPurpose?: unknown;
  frequency?: unknown;
  answers?: unknown;
  takeaway?: unknown;
  caution?: unknown;
  website?: unknown;
};

const cohorts = new Set([
  "Ny universitetsstuderende",
  "Kandidatstuderende",
  "Andet",
  "First-year university student",
  "Master's student",
  "Other",
]);

function shortText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function option(value: unknown, maximum: number) {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= maximum
    ? Number(value)
    : undefined;
}

const questionOptions = [6, 6, 6, 7, 5, 5, 6, 5, 5, 5];

export async function POST(request: Request) {
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 20_000) {
      return Response.json({ error: "Too much text" }, { status: 413 });
    }

    const payload = (await request.json()) as Payload;
    if (payload.website) {
      return Response.json({ ok: true }, { status: 201 });
    }

    const participantCode = shortText(payload.participantCode, 12).toUpperCase();
    const phase = payload.phase === "before" || payload.phase === "after" ? payload.phase : "";
    const cohort = shortText(payload.cohort, 60);
    const answers = payload.answers && typeof payload.answers === "object"
      ? (payload.answers as Record<string, unknown>)
      : {};
    const values = ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10"].map(
      (key, index) => option(answers[key], questionOptions[index]),
    );

    if (!/^[A-Z0-9-]{4,12}$/.test(participantCode) || !phase || !cohorts.has(cohort)) {
      return Response.json({ error: "Invalid participant information" }, { status: 400 });
    }
    if (values.some((value) => value === undefined)) {
      return Response.json({ error: "Invalid response" }, { status: 400 });
    }

    const tools = Array.isArray(payload.tools)
      ? payload.tools.filter((item) => typeof item === "string").slice(0, 10)
      : [];
    const toolPurpose = shortText(payload.toolPurpose, 600);
    const frequency = shortText(payload.frequency, 80);
    const takeaway = shortText(payload.takeaway, 800);
    const caution = shortText(payload.caution, 800);

    if (phase === "before" && (!tools.length || !frequency)) {
      return Response.json({ error: "The background questions are missing" }, { status: 400 });
    }

    const db = env.DB;
    if (!db) {
      throw new Error("Database binding is unavailable");
    }

    await db.prepare(
      `INSERT INTO responses (
        response_id, participant_code, phase, survey_version, cohort, tools, tool_purpose,
        frequency, q3, q4, q5, q6, q7, q8, q9, q10, q11, q12, takeaway, caution
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(participant_code, phase) DO UPDATE SET
        survey_version = excluded.survey_version,
        cohort = excluded.cohort,
        tools = excluded.tools,
        tool_purpose = excluded.tool_purpose,
        frequency = excluded.frequency,
        q3 = excluded.q3,
        q4 = excluded.q4,
        q5 = excluded.q5,
        q6 = excluded.q6,
        q7 = excluded.q7,
        q8 = excluded.q8,
        q9 = excluded.q9,
        q10 = excluded.q10,
        q11 = excluded.q11,
        q12 = excluded.q12,
        takeaway = excluded.takeaway,
        caution = excluded.caution,
        updated_at = CURRENT_TIMESTAMP`,
    ).bind(
      crypto.randomUUID(),
      participantCode,
      phase,
      2,
      cohort,
      JSON.stringify(tools),
      toolPurpose,
      frequency,
      ...values,
      takeaway,
      caution,
    ).run();

    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ error: "The responses could not be saved" }, { status: 500 });
  }
}
