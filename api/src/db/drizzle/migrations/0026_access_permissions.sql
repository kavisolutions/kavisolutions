CREATE TABLE "extra_permissions" (
	"user_id" text NOT NULL,
	"permission_id" integer NOT NULL,
	"effect" text DEFAULT 'grant' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "extra_permissions_user_id_permission_id_pk" PRIMARY KEY("user_id","permission_id"),
	CONSTRAINT "extra_permissions_effect_check" CHECK ("extra_permissions"."effect" in ('grant', 'revoke'))
);
--> statement-breakpoint
ALTER TABLE "roles" ADD COLUMN "parent_id" integer;--> statement-breakpoint
ALTER TABLE "extra_permissions" ADD CONSTRAINT "extra_permissions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extra_permissions" ADD CONSTRAINT "extra_permissions_permission_id_permissions_id_fk" FOREIGN KEY ("permission_id") REFERENCES "public"."permissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "extra_permissions_user_id_idx" ON "extra_permissions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "extra_permissions_permission_id_idx" ON "extra_permissions" USING btree ("permission_id");--> statement-breakpoint
ALTER TABLE "roles" ADD CONSTRAINT "roles_parent_id_roles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."roles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "roles_parent_id_idx" ON "roles" USING btree ("parent_id");