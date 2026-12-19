-- Resume text used together with skills / job description when generating
-- candidate-specific assessment questions.
ALTER TABLE "career_candidate_profiles"
  ADD COLUMN IF NOT EXISTS "resume_text" text NOT NULL DEFAULT '';
