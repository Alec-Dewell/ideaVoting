CREATE TABLE `audit_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`action` text NOT NULL,
	`comment_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`comment_id`) REFERENCES `comments`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "audit_log_action" CHECK("audit_log"."action" in ('edited', 'deleted', 'archived'))
);
--> statement-breakpoint
CREATE TABLE `board_access` (
	`user_id` text NOT NULL,
	`board_id` text NOT NULL,
	PRIMARY KEY(`user_id`, `board_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `boards` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`jira_project_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `boards_jira_project_key_unique` ON `boards` (`jira_project_key`);--> statement-breakpoint
CREATE TABLE `comments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`jira_issue_id` text NOT NULL,
	`text` text NOT NULL,
	`created_at` integer NOT NULL,
	`edited_at` integer,
	`state` text NOT NULL,
	`jira_insight_id` text,
	`sending_state` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "comments_state" CHECK("comments"."state" in ('visible', 'archived', 'deleted')),
	CONSTRAINT "comments_sending_state" CHECK("comments"."sending_state" in ('pending', 'sent', 'failed'))
);
--> statement-breakpoint
CREATE INDEX `comments_idea` ON `comments` (`jira_issue_id`);--> statement-breakpoint
CREATE TABLE `idea_value_areas` (
	`jira_issue_id` text NOT NULL,
	`value_area` text NOT NULL,
	PRIMARY KEY(`jira_issue_id`, `value_area`),
	FOREIGN KEY (`jira_issue_id`) REFERENCES `ideas`(`jira_issue_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "idea_value_areas_value_area" CHECK("idea_value_areas"."value_area" in ('Future Proofing', 'Productivity Gain', 'Enabling Scale', 'Revenue Generation', 'Cost Reduction', 'Core Metric Performance', 'Employee Experience', 'Candidate / Client Experience', 'Risk Reduction'))
);
--> statement-breakpoint
CREATE TABLE `ideas` (
	`jira_issue_id` text PRIMARY KEY NOT NULL,
	`jira_key` text NOT NULL,
	`board_id` text NOT NULL,
	`title` text NOT NULL,
	`public_summary` text,
	`status_id` text NOT NULL,
	`reason` text,
	`created_at` integer NOT NULL,
	`last_refreshed_at` integer NOT NULL,
	`open_to_voting` integer NOT NULL,
	`reach` integer,
	`released_at` integer,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "ideas_reach" CHECK("ideas"."reach" between 1 and 5)
);
--> statement-breakpoint
CREATE INDEX `ideas_board` ON `ideas` (`board_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`role` text NOT NULL,
	`team` text NOT NULL,
	`job_title` text,
	`persona` text,
	`is_active` integer NOT NULL,
	CONSTRAINT "users_role" CHECK("users"."role" in ('staff', 'pm', 'admin')),
	CONSTRAINT "users_persona" CHECK("users"."persona" in ('Recruiter 0-12', 'Recruiter 12+', 'Billing Manager', 'Non-Billing Manager', 'Director', 'Talent Development', 'FP&A', 'WFOps', 'Transactional Finance', 'IT'))
);
--> statement-breakpoint
CREATE TABLE `vote_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`jira_issue_id` text NOT NULL,
	`action` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "vote_history_action" CHECK("vote_history"."action" in ('added', 'removed'))
);
--> statement-breakpoint
CREATE INDEX `vote_history_idea` ON `vote_history` (`jira_issue_id`);--> statement-breakpoint
CREATE TABLE `votes` (
	`user_id` text NOT NULL,
	`jira_issue_id` text NOT NULL,
	`voted_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `jira_issue_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `votes_idea` ON `votes` (`jira_issue_id`);