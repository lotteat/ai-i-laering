import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const responses = sqliteTable(
  "responses",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    responseId: text("response_id").notNull(),
    participantCode: text("participant_code").notNull(),
    phase: text("phase").notNull(),
    surveyVersion: integer("survey_version").notNull().default(1),
    cohort: text("cohort").notNull(),
    tools: text("tools").notNull().default("[]"),
    toolPurpose: text("tool_purpose").notNull().default(""),
    frequency: text("frequency").notNull().default(""),
    usefulnessRatings: text("usefulness_ratings").notNull().default("{}"),
    usefulnessOther: text("usefulness_other").notNull().default(""),
    usefulnessOtherRating: integer("usefulness_other_rating"),
    aiRoles: text("ai_roles").notNull().default("[]"),
    roleOther: text("role_other").notNull().default(""),
    cheatingConcern: integer("cheating_concern"),
    q3: integer("q3"),
    q4: integer("q4"),
    q5: integer("q5"),
    q6: integer("q6"),
    q7: integer("q7"),
    q8: integer("q8"),
    q9: integer("q9"),
    q10: integer("q10"),
    q11: integer("q11"),
    q12: integer("q12"),
    takeaway: text("takeaway").notNull().default(""),
    caution: text("caution").notNull().default(""),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("responses_code_phase_unique").on(
      table.participantCode,
      table.phase,
    ),
    uniqueIndex("responses_response_id_unique").on(table.responseId),
  ],
);
