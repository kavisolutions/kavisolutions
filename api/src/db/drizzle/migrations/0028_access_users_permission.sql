-- Dedicated permission for managing login users and their access roles.
-- Super Admin only by default; role/permission editing stays separate.
INSERT INTO "permissions" ("code", "name", "description", "sort_order") VALUES
  ('access.users.manage', 'Manage users', 'Assign access roles and per-user permission overrides to login users', 23)
ON CONFLICT ("code") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "sort_order" = EXCLUDED."sort_order";

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
JOIN "permissions" p ON p."code" = 'access.users.manage'
WHERE r."code" = 'super_admin'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
