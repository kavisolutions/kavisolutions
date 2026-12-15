-- Production originally had a legacy role occupying id 6, so the earlier
-- id-based seed never created the super_admin role. Ensure it exists and has
-- the full permission catalog. Idempotent.
INSERT INTO "roles" ("code", "name", "sort_order")
SELECT 'super_admin', 'Super Admin', COALESCE((SELECT MAX("sort_order") FROM "roles"), 0) + 1
WHERE NOT EXISTS (SELECT 1 FROM "roles" WHERE "code" = 'super_admin');

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" = 'super_admin'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
