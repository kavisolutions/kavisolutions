-- Access-control catalog + default role grants.
-- Idempotent: safe to re-run on an existing database.
--
-- Role hierarchy (permissions granted to a child also apply to its ancestors):
--   super_admin
--   └── admin
--       ├── developer
--       └── marketing
--
-- Effective permissions for a user:
--   (role grants from the assigned role + its descendants + extra grants)
--   minus extra revokes
-- Revoke always wins over a role grant.

-- 1. Access roles used by the admin portal.
INSERT INTO "roles" ("code", "name", "sort_order") VALUES
  ('developer', 'Developer', 9),
  ('marketing', 'Marketing', 10)
ON CONFLICT ("code") DO NOTHING;

-- 2. Role hierarchy.
UPDATE "roles" SET "parent_id" = NULL WHERE "code" = 'super_admin';

UPDATE "roles" AS child
SET "parent_id" = parent."id"
FROM "roles" AS parent
WHERE child."code" = 'admin'
  AND parent."code" = 'super_admin';

UPDATE "roles" AS child
SET "parent_id" = parent."id"
FROM "roles" AS parent
WHERE child."code" IN ('developer', 'marketing')
  AND parent."code" = 'admin';

-- 3. Replace the legacy vertical catalog with the admin surface catalog.
DELETE FROM "role_permissions"
WHERE "permission_id" IN (
  SELECT "id" FROM "permissions"
  WHERE "code" IN ('kavi', 'survey', 'fellow', 'farm', 'social', 'teams', 'people')
);

DELETE FROM "permissions"
WHERE "code" IN ('kavi', 'survey', 'fellow', 'farm', 'social', 'teams', 'people');

INSERT INTO "permissions" ("code", "name", "description", "sort_order") VALUES
  ('admin.portal',           'Admin portal',           'Enter the admin portal and see the admin navigation shell', 1),
  ('access.roles.manage',    'Manage access roles',    'Create roles, set hierarchy, and edit role permissions', 2),
  ('access.admins.manage',   'Manage administrators',  'Add or remove administrators and assign access roles', 3),
  ('workspace.settings',     'Settings',               'Company profile, support metadata, and public page publishing', 4),
  ('workspace.team',         'Team members',           'Add, edit, and remove public team members', 5),
  ('workspace.role_titles',  'Job titles',             'Manage team job titles used by the public directory', 6),
  ('workspace.teams',        'Teams',                  'Create and manage organisation teams', 7),
  ('workspace.projects',     'Projects',               'Manage featured projects, stacks, and live links', 8),
  ('workspace.certificates', 'Certificates',           'Issue, revoke, and reinstate certificates', 9),
  ('workspace.leads',        'Lead inbox',             'View and update leads from every service', 10),
  ('workspace.social',       'Social agent',           'Plan, generate, and publish social content', 11),
  ('workspace.programme',    'Programme operations',   'Colleges, sessions, fees, payroll, clients, placements, donations, Gurukulam', 12),
  ('service.web',            'Web Development',        'Manage the Web Development service page and leads', 13),
  ('service.mobile',         'Mobile Development',     'Manage the Mobile Development service page', 14),
  ('service.product',        'Product Design',         'Manage the Product Design service page', 15),
  ('service.marketing',      'Digital Marketing',      'Manage the Digital Marketing service page', 16),
  ('service.ai_blockchain',  'AI & Blockchain',        'Manage the AI & Blockchain service page', 17),
  ('service.financial',      'Financial Services',     'Manage the Financial Services page and leads', 18),
  ('service.government',     'Government Technology',  'Manage the Government Technology page and leads', 19),
  ('service.farms',          'Kavi Farms',             'Manage the Kavi Farms page and leads', 20),
  ('service.survey',         'Survey & Research',      'Manage survey content, surveyors, and enquiries', 21),
  ('service.fellowship',     'Fellowship programme',   'Manage applications, reviews, interviews, mentors, onboarding, alumni, and cases', 22)
ON CONFLICT ("code") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "sort_order" = EXCLUDED."sort_order";

-- 4. Default role grants. Super Admin intentionally receives the full catalog;
--    Admin receives everything except access-role and administrator management.
WITH grants ("role_code", "permission_code") AS (
  VALUES
    -- Super Admin: full catalog.
    ('super_admin', 'admin.portal'),
    ('super_admin', 'access.roles.manage'),
    ('super_admin', 'access.admins.manage'),
    ('super_admin', 'workspace.settings'),
    ('super_admin', 'workspace.team'),
    ('super_admin', 'workspace.role_titles'),
    ('super_admin', 'workspace.teams'),
    ('super_admin', 'workspace.projects'),
    ('super_admin', 'workspace.certificates'),
    ('super_admin', 'workspace.leads'),
    ('super_admin', 'workspace.social'),
    ('super_admin', 'workspace.programme'),
    ('super_admin', 'service.web'),
    ('super_admin', 'service.mobile'),
    ('super_admin', 'service.product'),
    ('super_admin', 'service.marketing'),
    ('super_admin', 'service.ai_blockchain'),
    ('super_admin', 'service.financial'),
    ('super_admin', 'service.government'),
    ('super_admin', 'service.farms'),
    ('super_admin', 'service.survey'),
    ('super_admin', 'service.fellowship'),

    -- Admin: all workspace and service permissions.
    ('admin', 'admin.portal'),
    ('admin', 'workspace.settings'),
    ('admin', 'workspace.team'),
    ('admin', 'workspace.role_titles'),
    ('admin', 'workspace.teams'),
    ('admin', 'workspace.projects'),
    ('admin', 'workspace.certificates'),
    ('admin', 'workspace.leads'),
    ('admin', 'workspace.social'),
    ('admin', 'workspace.programme'),
    ('admin', 'service.web'),
    ('admin', 'service.mobile'),
    ('admin', 'service.product'),
    ('admin', 'service.marketing'),
    ('admin', 'service.ai_blockchain'),
    ('admin', 'service.financial'),
    ('admin', 'service.government'),
    ('admin', 'service.farms'),
    ('admin', 'service.survey'),
    ('admin', 'service.fellowship'),

    -- Developer: engineering services and the project/team workspace.
    ('developer', 'admin.portal'),
    ('developer', 'workspace.team'),
    ('developer', 'workspace.projects'),
    ('developer', 'service.web'),
    ('developer', 'service.mobile'),
    ('developer', 'service.product'),
    ('developer', 'service.ai_blockchain'),

    -- Marketing: marketing service, social, and the lead inbox.
    ('marketing', 'admin.portal'),
    ('marketing', 'workspace.leads'),
    ('marketing', 'workspace.social'),
    ('marketing', 'service.marketing')
)
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM grants g
JOIN "roles" r ON r."code" = g."role_code"
JOIN "permissions" p ON p."code" = g."permission_code"
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
