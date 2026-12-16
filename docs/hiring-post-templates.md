# "We are hiring" post templates

Reference: the LinkedIn hiring post shared in task #226
(`https://www.linkedin.com/posts/asha-scaria-vettoor_swara-hiring-womenatwork-activity-7340348015179669504-nUj2`)
and the team's follow-up decision: **keep one consistent Kavi hiring theme**
(legacy standard theme) and vary the presentation per role/theme instead of
reusing the exact same post every time.

Use this guide for every opening at Kavi Solutions, Kavi Fellowship and Kavi
Institute.

## 1. Standard theme (do not change per post)

| Element | Standard |
| --- | --- |
| Brand | Kavi Solutions logo + vertical name (Fellowship / Institute / Career) |
| Palette | Deep navy `#0B1220`, indigo `#4F46E5`, off-white `#F8FAFC`, accent teal `#14B8A6`, warning amber `#F59E0B` |
| Headline | Bold, sentence case, role-first: `We are hiring — <Role>` |
| Proof line | One line about the team/mission, no inflated claims |
| Role card | Role, location / mode, experience, compensation band only if approved |
| CTA | `Apply at kavisolutions.in/career` or the current application route |
| Footer | `#KaviSolutions #Hiring #<RoleTag>` and the vertical's standard tag |
| Accessibility | Text contrast ≥ 4.5:1, no text baked into busy photos, alt text on every image |

Never invent a salary, client name, placement guarantee or employee count.
Use the approved numbers from the job requisition.

## 2. Post copy template

```text
We are hiring — {{role_title}}

{{one_line_mission}}

What you will do
• {{responsibility_1}}
• {{responsibility_2}}
• {{responsibility_3}}

What we are looking for
• {{skill_or_experience_1}}
• {{skill_or_experience_2}}
• {{qualification_or_mindset}}

Location: {{location}} · {{work_mode}}
Experience: {{experience}}
{{salary_line_if_approved}}

{{application_cta}}
{{contact_or_deadline}}

#KaviSolutions #Hiring #{{role_tag}}
```

Keep it under ~180 words. Put the role in the first line. One CTA only.

## 3. Presentation variants by theme

The theme stays the same; the card layout and supporting visual changes with
the recruiting theme:

| Theme | Visual presentation | Suggested caption hook |
| --- | --- | --- |
| Engineering / Web / Mobile | Dark code-card layout, role chip, stack icons, one architecture line-art motif | "Build systems that ship." |
| AI / Data | Indigo grid + node/constellation motif, small example workflow | "Turn applied AI into production work." |
| Product / Design | Light surface card, before/after UI strip, generous whitespace | "Design products people actually use." |
| Growth / Marketing | Teal/amber metric-card layout with three channel chips | "Grow brands with measurable work." |
| Fellowship / Institute | Warm amber/teal story card, cohort dates and eligibility chips | "Start your career with real work." |
| Operations / Finance / HR | Clean table-style card with process steps and role badge | "Keep the engine running." |
| Internship / Early career | Bright accent card with learning-path chips and mentorship line | "Learn by doing, with mentorship." |

Variants to produce for each opening (pick 2–3, not all at once):

1. **Single-image post** — 1200×1200 or 1200×628, headline + role card + CTA.
2. **Carousel (4–6 slides)** — 1 cover, 2 role & mission, 3 responsibilities,
   4 requirements, 5 process/timeline, 6 CTA.
3. **Story / vertical (1080×1920)** — cover + role + swipe/apply sticker area.
4. **Text-only LinkedIn post** — copy template above, with a simple logo image.
5. **WhatsApp / Telegram forward** — short 60-word version with link.

## 4. Example: Senior Backend Engineer

```text
We are hiring — Senior Backend Engineer (Go)

Kavi Solutions builds production web platforms, field-research tools and
internal products for teams across India.

What you will do
• Design idempotent APIs and reliable data flows for high-volume platforms
• Own observability, performance and failure handling in production
• Review code and mentor engineers on distributed-systems fundamentals

What we are looking for
• 4–7 years building backend services (Go or similar)
• Strong SQL/PostgreSQL and API design experience
• Comfortable owning a feature from design to deployment

Location: Hyderabad · On-site / Hybrid
Experience: 4–7 years

Apply at kavisolutions.in/career or DM for the full job description.

#KaviSolutions #Hiring #BackendEngineer
```

## 5. Approval and reuse checklist

- [ ] Role details match the requisition: title, location, mode, experience.
- [ ] Compensation is included only if approved for public posting.
- [ ] No client names, placement guarantees or unverifiable statistics.
- [ ] Image has readable contrast, logo, CTA and correct application URL.
- [ ] Tracking link or UTM added if the post is part of a campaign.
- [ ] Post is scheduled in the social planner and approved before publishing.
- [ ] Update the shared hiring image template (not a new theme) when a new
      role family is added.

## 6. Where to keep assets

- Copy: this document or the social planner content queue.
- Images/carousels: social planner asset library (MinIO/Drive), named
  `hiring-<role-slug>-<yyyy-mm>-<variant>`.
- Reusable design source: keep one editable master file per theme; export
  variants from the master rather than starting from scratch.
