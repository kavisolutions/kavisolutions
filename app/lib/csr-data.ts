/* Content for the Kavi Solutions CSR wing page (task #259).
   Focus areas are starting themes, not claims of existing partnerships. */

export const CSR_HERO = {
  eyebrow: "Kavi Solutions CSR Wing",
  title: "Social impact,",
  highlight: "built with partners.",
  description:
    "The Kavi Solutions CSR wing finds social issues worth solving, partners with NGOs already working on them, and helps both new ideas and existing work grow through funding, marketing, content, technology and research support.",
  metrics: [
    { value: "2 aims", label: "Fund new ideas · Grow existing work" },
    { value: "6 themes", label: "Starting focus areas" },
    { value: "Marketing first", label: "Then content & tech teams" },
    { value: "Fellows & alumni", label: "Real project experience" },
  ],
} as const;

export const CSR_AIMS = [
  {
    title: "Fund new ideas",
    summary:
      "Identify a social issue, find NGOs already working on it, connect with them, pitch a clear idea and help secure CSR funds to implement it.",
  },
  {
    title: "Help existing work grow",
    summary:
      "Some people and NGOs already have an idea but lack reach, a social media profile, a proper technical setup or content. We help with that and charge for the work or service.",
  },
] as const;

export const CSR_FOCUS_AREAS = [
  {
    icon: "🎓",
    title: "Education & employability",
    summary: "Learning access, career guidance, skills and pathways from education to employment.",
  },
  {
    icon: "🌱",
    title: "Rural livelihoods & farming",
    summary: "Regenerative agriculture, farmer income, village enterprises and rural tourism.",
  },
  {
    icon: "📱",
    title: "Digital access & public services",
    summary: "Helping communities discover and use government schemes, services and digital tools.",
  },
  {
    icon: "🩺",
    title: "Health, wellbeing & safety",
    summary: "Community health awareness, wellbeing and safety initiatives with local partners.",
  },
  {
    icon: "🌳",
    title: "Environment & climate resilience",
    summary: "Water, soil, trees, waste and climate-resilient village practices.",
  },
  {
    icon: "📊",
    title: "Research & impact assessment",
    summary: "Field research, baselines, beneficiary feedback and honest impact reporting.",
  },
] as const;

export const CSR_PROCESS = [
  {
    step: "01",
    title: "Listen & shortlist",
    summary: "Talk to NGOs and communities, document the issue and add them to the internal tracker. Names stay exploratory until agreed.",
  },
  {
    step: "02",
    title: "Pitch & fund",
    summary: "Prepare a one-page pitch and short deck for NGOs and CSR funders, with a clear budget, timeline and outcomes.",
  },
  {
    step: "03",
    title: "Prove the project",
    summary: "Marketing and communications starts first. A project is 'cracked' when an NGO partner and funding or paid scope are confirmed.",
  },
  {
    step: "04",
    title: "Bring in content & tech",
    summary: "Once proven, content, technology, research and fellows join to deliver the work and measure outcomes.",
  },
] as const;

export const CSR_PAID_SERVICES = [
  {
    title: "Social media setup",
    summary: "Profiles, content pillars, a first-month calendar and initial posts for NGOs starting their digital journey.",
  },
  {
    title: "Content & storytelling",
    summary: "Captions, posters, short videos, newsletters and impact stories that show the work honestly.",
  },
  {
    title: "Website & technology",
    summary: "Simple websites, donation and enquiry forms, email setup and practical automation for small teams.",
  },
  {
    title: "Research & reporting",
    summary: "Surveys, baseline/endline studies, data analysis and clear impact reports for funders and boards.",
  },
] as const;

export const CSR_FELLOW_PATH = [
  {
    title: "During the fellowship",
    summary: "Fellows work on selected NGO projects and initiatives as part of their real-world work.",
  },
  {
    title: "After the fellowship",
    summary: "Fellows who are interested can continue with those NGOs or initiatives and join the alumni network.",
  },
  {
    title: "Alumni & mentors",
    summary: "Alumni can mentor new fellows, refer candidates, share opportunities and support CSR projects.",
  },
] as const;

export const CSR_ROLES = [
  "NGO / social initiative",
  "CSR funder / company",
  "Prospective fellow / volunteer",
  "Alumni / mentor",
  "Other partner",
] as const;

export const CSR_CONTACT = {
  email: "support@kavisolutions.in",
  location: "India · Remote-first, working with partners across locations",
} as const;
