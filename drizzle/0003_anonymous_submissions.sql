CREATE TYPE "public"."tier_rank" AS ENUM('S', 'A', 'B', 'C', 'D', 'WHO?');--> statement-breakpoint
CREATE TABLE "submission_placements" (
	"submission_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"tier" "tier_rank" NOT NULL,
	CONSTRAINT "submission_placements_submission_id_member_id_pk" PRIMARY KEY("submission_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"browser_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submissions_browser_id_unique" UNIQUE("browser_id")
);
--> statement-breakpoint
ALTER TABLE "submission_placements" ADD CONSTRAINT "submission_placements_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_placements" ADD CONSTRAINT "submission_placements_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "submission_placements_member_tier_idx" ON "submission_placements" USING btree ("member_id","tier");