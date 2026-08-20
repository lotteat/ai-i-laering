ALTER TABLE `responses` ADD `usefulness_ratings` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `responses` ADD `usefulness_other` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `responses` ADD `usefulness_other_rating` integer;--> statement-breakpoint
ALTER TABLE `responses` ADD `ai_roles` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `responses` ADD `role_other` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `responses` ADD `cheating_concern` integer;