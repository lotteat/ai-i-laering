import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

type Payload = {
  participantCode?: unknown;
  phase?: unknown;
  cohort?: unknown;
  tools?: unknown;
  toolPurpose?: unknown;
  frequency?: unknown;
  usefulnessRatings?: unknown;
  usefulnessOther?: unknown;
  usefulnessOtherRating?: unknown;
  roles?: unknown;
  roleOther?: unknown;
  answers?: unknown;
  cheatingConcern?: unknown;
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
const usefulnessKeys = [
  "literatureReview",
  "brainstorming",
  "feedback",
  "examPreparation",
  "languageEditing",
  "realWorldProblems",
  "efficiency",
  "deeperUnderstanding",
];
const allowedRoles = new Set([
  "An additional supervisor",
  "An additional team member",
  "A tutor or teacher",
  "A critical reviewer",
  "A technical assistant",
  "An answer generator",
  "Another role",
  "I do not use AI in this way",
]);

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
    const cheatingConcern = option(payload.cheatingConcern, 5);

    if (!/^[A-Z0-9-]{4,12}$/.test(participantCode) || !phase || !cohorts.has(cohort)) {
      return Response.json({ error: "Invalid participant information" }, { status: 400 });
    }
    if (values.some((value) => value === undefined) || cheatingConcern === undefined) {
      return Response.json({ error: "Invalid response" }, { status: 400 });
    }

    const tools = Array.isArray(payload.tools)
      ? payload.tools.filter((item) => typeof item === "string").slice(0, 10)
      : [];
    const toolPurpose = shortText(payload.toolPurpose, 600);
    const frequency = shortText(payload.frequency, 80);
    const usefulnessInput = payload.usefulnessRatings && typeof payload.usefulnessRatings === "object"
      ? payload.usefulnessRatings as Record<string, unknown>
      : {};
    const usefulnessValues = Object.fromEntries(
      usefulnessKeys.map((key) => [key, option(usefulnessInput[key], 6)]),
    );
    const usefulnessOther = shortText(payload.usefulnessOther, 120);
    const usefulnessOtherRating = option(payload.usefulnessOtherRating, 6);
    const roles = Array.isArray(payload.roles)
      ? payload.roles.filter((item): item is string => typeof item === "string" && allowedRoles.has(item)).slice(0, 8)
      : [];
    const roleOther = shortText(payload.roleOther, 160);
    const takeaway = shortText(payload.takeaway, 800);
    const caution = shortText(payload.caution, 800);

    if (phase === "before") {
      const missingUsefulness = Object.values(usefulnessValues).some((value) => value === undefined);
      const incompleteOther = Boolean(usefulnessOther) !== Boolean(usefulnessOtherRating);
      const invalidOtherRole = roles.includes("Another role") && !roleOther;
      const conflictingRoles = roles.includes("I do not use AI in this way") && roles.length > 1;
      if (!tools.length || !frequency || !roles.length || missingUsefulness || incompleteOther || invalidOtherRole || conflictingRoles) {
        return Response.json({ error: "The background questions are missing" }, { status: 400 });
      }
    }

    const db = env.DB;
    if (!db) {
      throw new Error("Database binding is unavailable");
    }

    await db.prepare(
      `INSERT INTO responses (
        response_id, participant_code, phase, survey_version, cohort, tools, tool_purpose,
        frequency, usefulness_ratings, usefulness_other, usefulness_other_rating,
        ai_roles, role_other, cheating_concern,
        q3, q4, q5, q6, q7, q8, q9, q10, q11, q12, takeaway, caution
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(participant_code, phase) DO UPDATE SET
        survey_version = excluded.survey_version,
        cohort = excluded.cohort,
        tools = excluded.tools,
        tool_purpose = excluded.tool_purpose,
        frequency = excluded.frequency,
        usefulness_ratings = excluded.usefulness_ratings,
        usefulness_other = excluded.usefulness_other,
        usefulness_other_rating = excluded.usefulness_other_rating,
        ai_roles = excluded.ai_roles,
        role_other = excluded.role_other,
        cheating_concern = excluded.cheating_concern,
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
      3,
      cohort,
      JSON.stringify(tools),
      toolPurpose,
      frequency,
      phase === "before" ? JSON.stringify(usefulnessValues) : "{}",
      phase === "before" ? usefulnessOther : "",
      phase === "before" && usefulnessOtherRating !== undefined ? usefulnessOtherRating : null,
      phase === "before" ? JSON.stringify(roles) : "[]",
      phase === "before" && roles.includes("Another role") ? roleOther : "",
      cheatingConcern,
      ...values,
      takeaway,
      caution,
    ).run();

    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ error: "The responses could not be saved" }, { status: 500 });
  }
}
