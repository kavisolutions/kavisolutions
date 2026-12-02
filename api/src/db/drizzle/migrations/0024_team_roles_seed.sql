-- Copy the job titles already used by the public team directory into the new
-- editable catalog. Access-control roles stay in "roles" and are not mixed in.
INSERT INTO "team_roles" ("name", "sort_order")
SELECT "role", row_number() OVER (ORDER BY "first_order", "role")::integer
FROM (
  SELECT trim("role") AS "role", min("sort_order") AS "first_order"
  FROM "team"
  WHERE trim("role") <> ''
  GROUP BY trim("role")
) AS existing
ON CONFLICT ("name") DO NOTHING;
