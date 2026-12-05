-- Access roles are independent. Remove the parent hierarchy entirely; every
-- role now owns exactly the permissions granted on its own row.
DROP INDEX IF EXISTS "roles_parent_id_idx";
ALTER TABLE "roles" DROP COLUMN IF EXISTS "parent_id";
