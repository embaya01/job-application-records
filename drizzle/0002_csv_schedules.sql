CREATE TYPE "public"."csv_frequency" AS ENUM('daily', 'weekly');--> statement-breakpoint
CREATE TABLE "csv_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"csv_content" text NOT NULL,
	"frequency" "csv_frequency" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"next_run_at" timestamp with time zone NOT NULL,
	"last_run_at" timestamp with time zone,
	"last_run_imported" integer,
	"last_run_skipped" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
