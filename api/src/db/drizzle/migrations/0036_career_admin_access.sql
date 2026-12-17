-- Add the Career & Hiring admin workspace to the shared Kavi Solutions admin.
INSERT INTO "permissions" ("code", "name", "description", "sort_order")
VALUES (
  'service.career',
  'Career & hiring',
  'Open the Career hiring administration workspace',
  23
)
ON CONFLICT ("code") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "sort_order" = EXCLUDED."sort_order";

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" IN ('super_admin', 'admin')
  AND p."code" = 'service.career'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
