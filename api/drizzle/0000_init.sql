CREATE TABLE `entries` (
	`id` text PRIMARY KEY NOT NULL,
	`card` integer NOT NULL,
	`rating` integer NOT NULL,
	`time` text NOT NULL,
	`device` text NOT NULL,
	`kind` text NOT NULL,
	`received_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`changed_at` text NOT NULL
);
