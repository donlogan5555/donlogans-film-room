CREATE TABLE `chess_players` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`rating` integer NOT NULL,
	`wins` integer NOT NULL,
	`draws` integer NOT NULL,
	`losses` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chess_players_name_unique` ON `chess_players` (`name`);--> statement-breakpoint
CREATE INDEX `chess_standings` ON `chess_players` (`rating`,`wins`,`name`);--> statement-breakpoint
CREATE TABLE `chess_tables` (
	`id` integer PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`state` text NOT NULL
);
