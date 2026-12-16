CREATE TABLE "talent_assignments" (
	"id" text PRIMARY KEY NOT NULL,
	"person_id" text NOT NULL,
	"initiative_id" text NOT NULL,
	"role" text DEFAULT '' NOT NULL,
	"allocation_percent" integer DEFAULT 20 NOT NULL,
	"engagement_model" text DEFAULT 'monthly-retainer' NOT NULL,
	"status" text DEFAULT 'proposed' NOT NULL,
	"start_date" text DEFAULT '' NOT NULL,
	"end_date" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "talent_initiatives" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"owner_name" text DEFAULT '' NOT NULL,
	"owner_email" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"required_skills" text[] DEFAULT '{}' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"remote_ok" boolean DEFAULT true NOT NULL,
	"hours_per_week" integer DEFAULT 0 NOT NULL,
	"budget_amount" integer DEFAULT 0 NOT NULL,
	"budget_currency" text DEFAULT 'INR' NOT NULL,
	"start_date" text DEFAULT '' NOT NULL,
	"end_date" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "talent_people" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"timezone" text DEFAULT 'Asia/Kolkata' NOT NULL,
	"skills" text[] DEFAULT '{}' NOT NULL,
	"languages" text[] DEFAULT '{}' NOT NULL,
	"availability" text DEFAULT '' NOT NULL,
	"capacity_hours_per_week" integer DEFAULT 40 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"engagement_model" text DEFAULT 'monthly-retainer' NOT NULL,
	"rate_amount" integer DEFAULT 0 NOT NULL,
	"rate_currency" text DEFAULT 'INR' NOT NULL,
	"engagement_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "talent_assignments" ADD CONSTRAINT "talent_assignments_person_id_talent_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."talent_people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talent_assignments" ADD CONSTRAINT "talent_assignments_initiative_id_talent_initiatives_id_fk" FOREIGN KEY ("initiative_id") REFERENCES "public"."talent_initiatives"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "talent_assignments_person_idx" ON "talent_assignments" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "talent_assignments_initiative_idx" ON "talent_assignments" USING btree ("initiative_id");--> statement-breakpoint
CREATE INDEX "talent_assignments_status_idx" ON "talent_assignments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "talent_initiatives_status_idx" ON "talent_initiatives" USING btree ("status");--> statement-breakpoint
CREATE INDEX "talent_initiatives_created_idx" ON "talent_initiatives" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "talent_people_status_idx" ON "talent_people" USING btree ("status");--> statement-breakpoint
CREATE INDEX "talent_people_location_idx" ON "talent_people" USING btree ("location");