CREATE TABLE "career_applications" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"job_id" text NOT NULL,
	"candidate_name" text NOT NULL,
	"candidate_email" text NOT NULL,
	"candidate_phone" text DEFAULT '' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"experience" text DEFAULT '' NOT NULL,
	"skills" text[] DEFAULT '{}' NOT NULL,
	"resume_url" text DEFAULT '' NOT NULL,
	"portfolio_url" text DEFAULT '' NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"ai_match" integer DEFAULT 0 NOT NULL,
	"stage" text DEFAULT 'applied' NOT NULL,
	"current_stage" text DEFAULT 'Under Review' NOT NULL,
	"status" text DEFAULT 'Under Review' NOT NULL,
	"assessment_status" text DEFAULT 'Pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_assessments" (
	"id" text PRIMARY KEY NOT NULL,
	"job_id" text,
	"name" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"duration_minutes" integer DEFAULT 45 NOT NULL,
	"total_questions" integer DEFAULT 30 NOT NULL,
	"max_marks" integer DEFAULT 100 NOT NULL,
	"passing_marks" integer DEFAULT 65 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_candidate_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"full_name" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"date_of_birth" text DEFAULT '' NOT NULL,
	"gender" text DEFAULT '' NOT NULL,
	"qualification" text DEFAULT '' NOT NULL,
	"college" text DEFAULT '' NOT NULL,
	"university" text DEFAULT '' NOT NULL,
	"passing_year" text DEFAULT '' NOT NULL,
	"score" text DEFAULT '' NOT NULL,
	"skills" text[] DEFAULT '{}' NOT NULL,
	"experience" text DEFAULT '' NOT NULL,
	"candidate_type" text DEFAULT 'Experienced' NOT NULL,
	"current_company" text DEFAULT '' NOT NULL,
	"designation" text DEFAULT '' NOT NULL,
	"resume_name" text DEFAULT '' NOT NULL,
	"resume_url" text DEFAULT '' NOT NULL,
	"linkedin_url" text DEFAULT '' NOT NULL,
	"github_url" text DEFAULT '' NOT NULL,
	"certifications" text DEFAULT '' NOT NULL,
	"key_projects" text DEFAULT '' NOT NULL,
	"profile_complete" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_exam_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"assessment_id" text NOT NULL,
	"slot_id" text,
	"user_id" text,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"submitted_at" timestamp with time zone,
	"last_saved_at" timestamp with time zone,
	"last_warning_at" timestamp with time zone,
	"answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"marked_for_review" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"current_question" integer DEFAULT 1 NOT NULL,
	"integrity_flags" integer DEFAULT 0 NOT NULL,
	"tab_switches" integer DEFAULT 0 NOT NULL,
	"objective_score" integer DEFAULT 0 NOT NULL,
	"subjective_score" integer DEFAULT 0 NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"max_score" integer DEFAULT 100 NOT NULL,
	"category_breakdown" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"strengths" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"improvements" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_exam_bookings" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"slot_id" text NOT NULL,
	"user_id" text,
	"status" text DEFAULT 'booked' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_exam_slots" (
	"id" text PRIMARY KEY NOT NULL,
	"assessment_id" text NOT NULL,
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone NOT NULL,
	"capacity" integer DEFAULT 30 NOT NULL,
	"booked_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_hr_evaluations" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"current_ctc" text DEFAULT '' NOT NULL,
	"expected_ctc" text DEFAULT '' NOT NULL,
	"notice_period" text DEFAULT '' NOT NULL,
	"culture_alignment" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_interviews" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"round" text DEFAULT 'Technical Round 1' NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"interviewer_email" text DEFAULT '' NOT NULL,
	"interviewer_name" text DEFAULT '' NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer DEFAULT 60 NOT NULL,
	"mode" text DEFAULT 'video' NOT NULL,
	"meeting_url" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"panel_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'Software Development' NOT NULL,
	"company" text DEFAULT 'Kavi Solutions' NOT NULL,
	"location" text DEFAULT 'Bengaluru' NOT NULL,
	"experience" text DEFAULT '' NOT NULL,
	"salary" text DEFAULT '' NOT NULL,
	"employment_type" text DEFAULT 'Full-time' NOT NULL,
	"work_mode" text DEFAULT 'Hybrid' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"posted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_offers" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"candidate_name" text DEFAULT '' NOT NULL,
	"job_title" text DEFAULT '' NOT NULL,
	"company" text DEFAULT 'Kaveri Cloud Systems Pvt. Ltd.' NOT NULL,
	"location" text DEFAULT 'Bengaluru' NOT NULL,
	"ref_number" text DEFAULT '' NOT NULL,
	"base_annual" integer DEFAULT 0 NOT NULL,
	"variable_annual" integer DEFAULT 0 NOT NULL,
	"total_annual" integer DEFAULT 0 NOT NULL,
	"joining_date" text DEFAULT '' NOT NULL,
	"respond_by" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_by" text DEFAULT '' NOT NULL,
	"released_at" timestamp with time zone,
	"responded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_otp_codes" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"purpose" text DEFAULT 'registration' NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_questions" (
	"id" text PRIMARY KEY NOT NULL,
	"assessment_id" text NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"type" text DEFAULT 'mcq' NOT NULL,
	"category" text DEFAULT 'General' NOT NULL,
	"prompt" text NOT NULL,
	"options" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"answer_key" text DEFAULT '' NOT NULL,
	"explanation" text DEFAULT '' NOT NULL,
	"marks" integer DEFAULT 2 NOT NULL,
	"status" text DEFAULT 'approved' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_scorecards" (
	"id" text PRIMARY KEY NOT NULL,
	"interview_id" text NOT NULL,
	"interviewer_email" text DEFAULT '' NOT NULL,
	"ratings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"recommendation" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "career_applications" ADD CONSTRAINT "career_applications_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_applications" ADD CONSTRAINT "career_applications_job_id_career_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."career_jobs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_assessments" ADD CONSTRAINT "career_assessments_job_id_career_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."career_jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_candidate_profiles" ADD CONSTRAINT "career_candidate_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_exam_attempts" ADD CONSTRAINT "career_exam_attempts_application_id_career_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."career_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_exam_attempts" ADD CONSTRAINT "career_exam_attempts_assessment_id_career_assessments_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "public"."career_assessments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_exam_attempts" ADD CONSTRAINT "career_exam_attempts_slot_id_career_exam_slots_id_fk" FOREIGN KEY ("slot_id") REFERENCES "public"."career_exam_slots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_exam_attempts" ADD CONSTRAINT "career_exam_attempts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_exam_bookings" ADD CONSTRAINT "career_exam_bookings_application_id_career_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."career_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_exam_bookings" ADD CONSTRAINT "career_exam_bookings_slot_id_career_exam_slots_id_fk" FOREIGN KEY ("slot_id") REFERENCES "public"."career_exam_slots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_exam_bookings" ADD CONSTRAINT "career_exam_bookings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_exam_slots" ADD CONSTRAINT "career_exam_slots_assessment_id_career_assessments_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "public"."career_assessments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_hr_evaluations" ADD CONSTRAINT "career_hr_evaluations_application_id_career_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."career_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_interviews" ADD CONSTRAINT "career_interviews_application_id_career_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."career_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_offers" ADD CONSTRAINT "career_offers_application_id_career_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."career_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_questions" ADD CONSTRAINT "career_questions_assessment_id_career_assessments_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "public"."career_assessments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_scorecards" ADD CONSTRAINT "career_scorecards_interview_id_career_interviews_id_fk" FOREIGN KEY ("interview_id") REFERENCES "public"."career_interviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "career_applications_user_idx" ON "career_applications" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "career_applications_job_idx" ON "career_applications" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "career_applications_stage_idx" ON "career_applications" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "career_applications_email_idx" ON "career_applications" USING btree ("candidate_email");--> statement-breakpoint
CREATE INDEX "career_applications_created_idx" ON "career_applications" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "career_assessments_job_idx" ON "career_assessments" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "career_assessments_status_idx" ON "career_assessments" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "career_candidate_profiles_user_unique" ON "career_candidate_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "career_candidate_profiles_email_unique" ON "career_candidate_profiles" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "career_exam_attempts_application_unique" ON "career_exam_attempts" USING btree ("application_id");--> statement-breakpoint
CREATE INDEX "career_exam_attempts_status_idx" ON "career_exam_attempts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "career_exam_attempts_assessment_idx" ON "career_exam_attempts" USING btree ("assessment_id");--> statement-breakpoint
CREATE INDEX "career_exam_bookings_application_idx" ON "career_exam_bookings" USING btree ("application_id");--> statement-breakpoint
CREATE INDEX "career_exam_bookings_slot_idx" ON "career_exam_bookings" USING btree ("slot_id");--> statement-breakpoint
CREATE INDEX "career_exam_slots_assessment_start_idx" ON "career_exam_slots" USING btree ("assessment_id","start_at");--> statement-breakpoint
CREATE INDEX "career_exam_slots_status_idx" ON "career_exam_slots" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "career_hr_evaluations_application_unique" ON "career_hr_evaluations" USING btree ("application_id");--> statement-breakpoint
CREATE INDEX "career_interviews_application_idx" ON "career_interviews" USING btree ("application_id");--> statement-breakpoint
CREATE INDEX "career_interviews_interviewer_idx" ON "career_interviews" USING btree ("interviewer_email");--> statement-breakpoint
CREATE INDEX "career_interviews_scheduled_idx" ON "career_interviews" USING btree ("scheduled_at");--> statement-breakpoint
CREATE UNIQUE INDEX "career_jobs_slug_unique" ON "career_jobs" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "career_jobs_status_posted_idx" ON "career_jobs" USING btree ("status","posted_at");--> statement-breakpoint
CREATE INDEX "career_jobs_category_idx" ON "career_jobs" USING btree ("category");--> statement-breakpoint
CREATE UNIQUE INDEX "career_offers_application_unique" ON "career_offers" USING btree ("application_id");--> statement-breakpoint
CREATE INDEX "career_offers_status_idx" ON "career_offers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "career_otp_email_purpose_idx" ON "career_otp_codes" USING btree ("email","purpose");--> statement-breakpoint
CREATE INDEX "career_otp_expires_idx" ON "career_otp_codes" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "career_questions_assessment_order_idx" ON "career_questions" USING btree ("assessment_id","order_index");--> statement-breakpoint
CREATE INDEX "career_questions_status_idx" ON "career_questions" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "career_scorecards_interview_unique" ON "career_scorecards" USING btree ("interview_id");--> statement-breakpoint
CREATE INDEX "career_scorecards_status_idx" ON "career_scorecards" USING btree ("status");