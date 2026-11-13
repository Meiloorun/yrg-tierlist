CREATE TABLE "members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"twitch_username" text,
	"twitter_username" text,
	CONSTRAINT "members_requires_username" CHECK (nullif(trim("members"."twitch_username"), '') is not null or nullif(trim("members"."twitter_username"), '') is not null)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "members_twitch_username_unique" ON "members" USING btree (lower("twitch_username"));--> statement-breakpoint
CREATE UNIQUE INDEX "members_twitter_username_unique" ON "members" USING btree (lower("twitter_username"));