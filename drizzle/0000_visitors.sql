CREATE TABLE `visitors` (
	`session` text PRIMARY KEY NOT NULL,
	`badge` text NOT NULL,
	`x` real NOT NULL,
	`z` real NOT NULL,
	`yaw` real NOT NULL,
	`seen` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `visitors_badge_unique` ON `visitors` (`badge`);