ALTER TABLE "certificates" ADD COLUMN "service" text DEFAULT 'fellowship' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "service" text DEFAULT 'web' NOT NULL;--> statement-breakpoint
CREATE INDEX "certificates_service_idx" ON "certificates" USING btree ("service");--> statement-breakpoint
CREATE INDEX "projects_service_idx" ON "projects" USING btree ("service");