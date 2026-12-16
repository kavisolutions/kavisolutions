# Kavi Institute — Education, Career & Employment Support

Task #244 and its subtasks #284–#290. Kavi Institute is planned as an
independent website under Kavi Solutions (part of the Kavi ecosystem), focused
on helping students and job seekers move from education to employment.

Phase 1 page is available at `/institute` in the main website and is hidden
until published in **Admin → Settings → Live pages**. The standalone site can
later reuse the same content and enquiry API when it moves to its own domain.

## Project overview

- **Project name:** Kavi Institute
- **Initiative:** Education, Career Guidance & Employment Support
- **Project type:** Independent website under Kavi Solutions
- **Primary objective:** Help students and job seekers make informed
  educational and career decisions, develop employable skills and access
  relevant employment opportunities.

## 1. Vision & Mission (task #284)

Kavi Institute aims to address one of India's most pressing challenges: the
struggle to find meaningful employment despite investing years in education.

Our vision is to build an education-to-employment platform that supports
students throughout their academic journey — from Kindergarten to postgraduate
studies and PhD — and helps them prepare for their professional careers.

Through education guidance, career planning, skill development and employment
assistance, we help students understand their career options and take
practical steps towards their professional goals.

**Ultimate aim:** improve employability and support students in finding
meaningful employment.

## 2. Target Audience (task #285)

- School students — Kindergarten to Class 12
- Diploma and undergraduate students
- Postgraduate students
- Research scholars and PhD candidates
- Fresh graduates and job seekers
- Working professionals seeking career growth or a career change

## 3. Core Services (task #286)

### Education & Career Guidance

Help students understand educational pathways, courses, colleges, scholarships,
competitive examinations and career opportunities. Explain what to study, why
to study it, and how educational choices influence future opportunities.

### Job & Employment Assistance

Help students and job seekers identify relevant jobs, internships,
apprenticeships and career-development programmes. Support resume preparation,
interview readiness, job applications and employment referrals where available.

### Career Planning

Help students make informed career decisions based on interests, skills,
qualifications and aspirations — from school education through higher
education, research and professional careers.

### Skill Development & Industry Readiness

Help students identify the skills employers need and understand the gap between
academic education and industry expectations. Facilitate access to training,
practical learning, industry exposure and professional development.

## 4. Annual Subscription Model (task #287)

Kavi Institute will operate through an annual subscription for students who
want its education, career guidance and employment support services. Students
subscribe voluntarily based on their academic year and the services they want.

| Academic Year | Proposed Annual Subscription |
| --- | --- |
| First Year | ₹5,000 |
| Second Year | ₹5,000+ |
| Third Year | Higher than the second year |
| Fourth Year and Beyond | Increasing progressively |

The fee increases as students progress through their academic journey. Exact
fee structure, eligibility, benefits and renewal conditions will be finalised
before implementation.

**Important:** the subscription is a payment for access to Kavi Institute's
services and support. It is **not** a placement fee and does not buy a
guaranteed job.

## 5. Employment Support — Our Approach (task #288)

Kavi Institute aims to improve employment prospects by providing guidance,
skill-development support and access to relevant opportunities:

- helping students identify suitable career paths;
- preparing students for industry expectations;
- sharing relevant job and internship opportunities;
- supporting resume preparation and interview readiness;
- facilitating access to employers and recruitment opportunities where
  available;
- encouraging continuous learning and professional development.

Kavi Institute does **not** guarantee employment or promise a job to every
subscriber. Outcomes depend on qualifications, skills, performance, employer
requirements and availability of opportunities.

## 6. Independent Website Concept (task #289)

Kavi Institute will have its own dedicated website, separate from the main
Kavi Solutions website while remaining part of the Kavi Solutions ecosystem.
It will serve as a central platform for:

- education and career guidance;
- course and scholarship information;
- job and internship opportunities;
- student registration and career profiles;
- annual subscription registration and payment;
- skill development and training programmes;
- career counselling and guidance requests;
- student success stories and employment achievements.

## 7. Expected Impact (task #290)

Kavi Institute aims to create a sustainable ecosystem where students get the
guidance and support they need to make informed career decisions and improve
employment prospects. Through education guidance, career planning, skill
development and employment assistance, it works to reduce the gap between
education and employment.

Long-term goal: a strong network of students, educational institutions,
employers and industry professionals creating better career opportunities for
students across India.

**Kavi Institute — From Education to Employment.**

## 8. Initial Phase Scope

1. Finalise vision, mission and branding.
2. Define education and career guidance services.
3. Finalise the annual subscription model and pricing.
4. Identify initial target audience and service areas.
5. Prepare website content and student registration/enquiry processes.
6. Establish partnerships with educational institutions, employers and training
   providers.
7. Plan student outreach and digital marketing campaigns.
8. Define services for subscribers and how they are delivered.

Expand gradually based on registrations, partnerships, resources and outcomes.

## 9. Implementation in this repo

| Piece | Location |
| --- | --- |
| Content data | `app/lib/institute-data.ts` |
| Page component | `app/components/InstitutePage.tsx` |
| Enquiry form | `app/components/InstituteForms.tsx` → `POST /api/institute/enquiries` |
| Route (gated) | `app/app/institute/page.tsx` (`page_institute_enabled`, hidden by default) |
| API module | `api/src/modules/institute/` |
| Leads inbox | service key `institute` |

## 10. Phase 1 checklist

- [x] Vision, audience, services, subscription and impact content documented.
- [x] Gated public page and student/institution enquiry form built.
- [x] Enquiries captured in the unified lead inbox (`institute` service).
- [ ] Publish the `/institute` page in Admin → Settings → Live pages.
- [ ] Publish the student enquiry email/contact details.
- [ ] Finalise subscription benefits, renewal terms and refund policy.
- [ ] Create the standalone domain/site when phase 1 content is approved.
