-- Every public service route now has a switch. Existing rows are left alone;
-- only missing keys are created with the pages in their current live state.
INSERT INTO "app_settings" ("key", "value", "updated_at") VALUES
  ('page_web_enabled', 'true', now()),
  ('page_mobile_enabled', 'true', now()),
  ('page_product_enabled', 'true', now()),
  ('page_marketing_enabled', 'true', now()),
  ('page_ai_blockchain_enabled', 'true', now()),
  ('page_government_enabled', 'true', now()),
  ('page_survey_enabled', 'true', now()),
  ('page_financial_enabled', 'true', now()),
  ('page_farms_enabled', 'true', now()),
  ('page_gurukulam_enabled', 'true', now())
ON CONFLICT ("key") DO NOTHING;
