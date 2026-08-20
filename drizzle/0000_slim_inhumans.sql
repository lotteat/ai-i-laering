CREATE TABLE `responses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`response_id` text NOT NULL,
	`participant_code` text NOT NULL,
	`phase` text NOT NULL,
	`cohort` text NOT NULL,
	`tools` text DEFAULT '[]' NOT NULL,
	`tool_purpose` text DEFAULT '' NOT NULL,
	`frequency` text DEFAULT '' NOT NULL,
	`q3` integer,
	`q4` integer,
	`q5` integer,
	`q6` integer,
	`q7` integer,
	`q8` integer,
	`q9` integer,
	`q10` integer,
	`takeaway` text DEFAULT '' NOT NULL,
	`caution` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `responses_code_phase_unique` ON `responses` (`participant_code`,`phase`);--> statement-breakpoint
CREATE UNIQUE INDEX `responses_response_id_unique` ON `responses` (`response_id`);