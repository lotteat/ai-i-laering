import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../../chatgpt-auth";

export const dynamic = "force-dynamic";

type ResponseRow = Record<string, string | number | null> & {
  tools: string;
  usefulness_ratings: string;
  ai_roles: string;
};

const headers = [
  "participant_code",
  "phase",
  "survey_version",
  "student_group",
  "ai_tools",
  "main_use",
  "frequency",
  "helpfulness_literature_review",
  "helpfulness_brainstorming",
  "helpfulness_feedback",
  "helpfulness_exam_preparation",
  "helpfulness_language_editing",
  "helpfulness_real_world_problems",
  "helpfulness_efficiency",
  "helpfulness_deeper_understanding",
  "other_study_activity",
  "helpfulness_other_activity",
  "ai_roles",
  "other_ai_role",
  "q1_view_of_ai",
  "q2_effect_on_own_thinking",
  "q3_starting_a_new_tool",
  "q4_when_result_is_not_useful",
  "q5_when_ai_is_used_for_ideas",
  "q6_effect_on_range_of_ideas",
  "q7_when_response_appears_convincing",
  "q8_explaining_accept_change_or_reject",
  "q9_explaining_result_without_ai",
  "q10_effect_on_understanding",
  "q11_concern_about_perceived_cheating",
  "q12_what_became_clearer",
  "q13_biggest_remaining_concern",
  "previous_q3",
  "previous_q4",
  "previous_q5",
  "previous_q6",
  "previous_q7",
  "previous_q8",
  "previous_q9",
  "previous_q10",
  "previous_q11",
  "previous_q12",
  "previous_open_response_1",
  "previous_open_response_2",
  "created_at",
  "updated_at",
];

const answerOptions = [
  ["Mostly useful", "More useful than problematic", "Both useful and problematic", "More problematic than useful", "Mostly problematic", "Not sure"],
  ["I think much less myself", "I think somewhat less", "It makes little difference", "I think somewhat more", "I think much more", "It depends on the task"],
  ["Very difficult", "Difficult", "Neither difficult nor easy", "Easy", "Very easy", "I have not tried this"],
  ["Use the result anyway", "Ask the same question again", "Change my approach", "Try another tool", "Ask someone for help", "Stop using the tool", "Something else"],
  ["Before developing my own ideas", "While developing my ideas", "After developing my own ideas", "It depends on the task", "I do not use AI for developing ideas"],
  ["It narrows the range", "It makes little difference", "It broadens the range", "It depends on the task", "Not sure"],
  ["Use it as it is", "Edit it", "Check it against other sources", "Compare it with other possible answers", "Decide not to use it", "It depends on the task"],
  ["Never", "Rarely", "Sometimes", "Often", "Always"],
  ["None of it", "Some of it", "Most of it", "All of it", "Not sure"],
  ["My understanding becomes weaker", "It makes little difference", "My understanding becomes deeper", "It depends on how I use AI", "Not sure"],
];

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

const usefulnessOptions = [
  "Not at all helpful",
  "Slightly helpful",
  "Moderately helpful",
  "Very helpful",
  "Extremely helpful",
  "I have not used AI for this",
];

const concernOptions = [
  "Not at all concerned",
  "Slightly concerned",
  "Moderately concerned",
  "Very concerned",
  "Extremely concerned",
];

function answerText(questionIndex: number, value: unknown) {
  const answerIndex = Number(value) - 1;
  return Number.isInteger(answerIndex) && answerIndex >= 0
    ? answerOptions[questionIndex]?.[answerIndex] ?? ""
    : "";
}

function optionText(options: string[], value: unknown) {
  const answerIndex = Number(value) - 1;
  return Number.isInteger(answerIndex) && answerIndex >= 0
    ? options[answerIndex] ?? ""
    : "";
}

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

function objectValue(value: string, key: string) {
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>)[key] : undefined;
  } catch {
    return undefined;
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
      participant_code, phase, survey_version, cohort, tools, tool_purpose, frequency,
      usefulness_ratings, usefulness_other, usefulness_other_rating,
      ai_roles, role_other, cheating_concern,
      q3, q4, q5, q6, q7, q8, q9, q10, q11, q12, takeaway, caution,
      created_at, updated_at
    FROM responses
    ORDER BY participant_code ASC,
      CASE phase WHEN 'before' THEN 0 ELSE 1 END ASC`,
  ).all<ResponseRow>();

  const rows = result.results.map((row) => {
    const surveyVersion = Number(row.survey_version || 1);
    const storedAnswers = [row.q3, row.q4, row.q5, row.q6, row.q7, row.q8, row.q9, row.q10, row.q11, row.q12];
    const currentAnswers = surveyVersion >= 2
      ? storedAnswers.map((value, index) => answerText(index, value))
      : Array(10).fill("");
    const previousAnswers = surveyVersion === 1
      ? storedAnswers
      : Array(10).fill("");

    return [
      row.participant_code,
      row.phase,
      surveyVersion,
      row.cohort,
      toolText(row.tools),
      row.tool_purpose,
      row.frequency,
      ...usefulnessKeys.map((key) => surveyVersion === 3
        ? optionText(usefulnessOptions, objectValue(row.usefulness_ratings, key))
        : ""),
      surveyVersion === 3 ? row.usefulness_other : "",
      surveyVersion === 3 ? optionText(usefulnessOptions, row.usefulness_other_rating) : "",
      surveyVersion === 3 ? toolText(row.ai_roles) : "",
      surveyVersion === 3 ? row.role_other : "",
      ...currentAnswers,
      surveyVersion === 3 ? optionText(concernOptions, row.cheating_concern) : "",
      surveyVersion >= 2 ? row.takeaway : "",
      surveyVersion >= 2 ? row.caution : "",
      ...previousAnswers,
      surveyVersion === 1 ? row.takeaway : "",
      surveyVersion === 1 ? row.caution : "",
      row.created_at,
      row.updated_at,
    ];
  });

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
