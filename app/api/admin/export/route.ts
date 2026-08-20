import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../../chatgpt-auth";

export const dynamic = "force-dynamic";

type ResponseRow = Record<string, string | number | null> & {
  tools: string;
};

const headers = [
  "participant_code",
  "phase",
  "student_group",
  "ai_tools",
  "main_use",
  "frequency",
  "q3_technical_confidence",
  "q4_adapting_use",
  "q5_new_perspectives",
  "q6_ownership",
  "q7_academic_assessment",
  "q8_reasoned_choice",
  "q9_openness",
  "q10_acceptable_or_cheating",
  "q11_explain_learning",
  "q12_continue_without_ai",
  "q13_helped_think_differently",
  "q14_changed_questioned_or_rejected",
  "created_at",
  "updated_at",
];

function csvCell(value: unknown) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function toolText(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.join(" | ") : value;
  } catch {
    return value;
  }
}

export async function GET() {
  const user = await getChatGPTUser();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!user) {
    return Response.json({ error: "Sign-in required" }, { status: 401 });
  }
  if (!adminEmail || user.email.toLowerCase() !== adminEmail) {
    return Response.json({ error: "Access denied" }, { status: 403 });
  }

  const result = await env.DB.prepare(
    `SELECT
      participant_code, phase, cohort, tools, tool_purpose, frequency,
      q3, q4, q5, q6, q7, q8, q9, q10, q11, q12, takeaway, caution,
      created_at, updated_at
    FROM responses
    ORDER BY participant_code ASC,
      CASE phase WHEN 'before' THEN 0 ELSE 1 END ASC`,
  ).all<ResponseRow>();

  const rows = result.results.map((row) => [
    row.participant_code,
    row.phase,
    row.cohort,
    toolText(row.tools),
    row.tool_purpose,
    row.frequency,
    row.q3,
    row.q4,
    row.q5,
    row.q6,
    row.q7,
    row.q8,
    row.q9,
    row.q10,
    row.q11,
    row.q12,
    row.takeaway,
    row.caution,
    row.created_at,
    row.updated_at,
  ]);

  const csv = `\uFEFF${[headers, ...rows]
    .map((row) => row.map(csvCell).join(";"))
    .join("\r\n")}`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ai-workshop-responses.csv"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
