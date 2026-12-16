/* Content for Kavi Institute (tasks #244, #284–#290).
   Copy follows the approved project overview; subscription details remain
   proposed until finalised before implementation. */

export const INSTITUTE_HERO = {
  eyebrow: "Kavi Institute",
  title: "From education",
  highlight: "to employment.",
  description:
    "Kavi Institute helps students and job seekers make informed education and career decisions, build employable skills and access relevant opportunities — from Kindergarten to postgraduate studies and PhD.",
  metrics: [
    { value: "K–PhD", label: "Support across the academic journey" },
    { value: "4", label: "Core service areas" },
    { value: "Annual", label: "Voluntary subscription model" },
    { value: "1 goal", label: "Improve employability" },
  ],
} as const;

export const INSTITUTE_VISION = {
  title: "Vision & Mission",
  lead: "Kavi Institute aims to address one of India's most pressing challenges: the struggle to find meaningful employment despite investing years in education.",
  body:
    "Our vision is to build an education-to-employment platform that supports students throughout their academic journey — from school to postgraduate studies and PhD — and helps them prepare for their professional careers. Through education guidance, career planning, skill development and employment assistance, we help students understand their career options and take practical steps towards their professional goals.",
  highlight: "Our ultimate aim is to improve employability and support students in finding meaningful employment.",
} as const;

export const INSTITUTE_AUDIENCE = [
  { title: "School students", detail: "Kindergarten to Class 12" },
  { title: "Diploma & undergraduate", detail: "Diploma and undergraduate students" },
  { title: "Postgraduate", detail: "Postgraduate students" },
  { title: "Research scholars", detail: "PhD candidates and researchers" },
  { title: "Fresh graduates", detail: "Graduates and job seekers" },
  { title: "Working professionals", detail: "Career growth or career change" },
] as const;

export const INSTITUTE_SERVICES = [
  {
    icon: "🧭",
    title: "Education & Career Guidance",
    summary:
      "Understand educational pathways, courses, colleges, scholarships, competitive examinations and career opportunities — what to study, why, and how choices shape future options.",
    items: [
      "Educational pathways, courses and colleges",
      "Scholarships and competitive examinations",
      "Career options and informed decision-making",
    ],
  },
  {
    icon: "💼",
    title: "Job & Employment Assistance",
    summary:
      "Identify relevant job opportunities, internships, apprenticeships and career-development programmes, with support for applications and interviews.",
    items: [
      "Job, internship and apprenticeship leads",
      "Resume preparation and interview readiness",
      "Application guidance and referrals where available",
    ],
  },
  {
    icon: "🗺️",
    title: "Career Planning",
    summary:
      "Make informed career decisions based on interests, skills, qualifications and professional aspirations, across school, higher education and research.",
    items: [
      "Interest, skill and qualification mapping",
      "Guidance from school through research and careers",
      "Practical next steps and career roadmaps",
    ],
  },
  {
    icon: "🚀",
    title: "Skill Development & Industry Readiness",
    summary:
      "Identify the skills employers need and close the gap between academic education and industry expectations through training and exposure.",
    items: [
      "Employer-required skill identification",
      "Training, practical learning and industry exposure",
      "Continuous professional development",
    ],
  },
] as const;

export const INSTITUTE_SUBSCRIPTION = [
  { year: "First Year", fee: "₹5,000" },
  { year: "Second Year", fee: "₹5,000+" },
  { year: "Third Year", fee: "Higher than the second year" },
  { year: "Fourth Year and Beyond", fee: "Increasing progressively" },
] as const;

export const INSTITUTE_SUPPORT_APPROACH = [
  "Helping students identify suitable career paths",
  "Preparing students for industry expectations",
  "Sharing relevant job and internship opportunities",
  "Supporting resume preparation and interview readiness",
  "Facilitating access to employers and recruitment opportunities where available",
  "Encouraging continuous learning and professional development",
] as const;

export const INSTITUTE_PLATFORM = [
  "Education and career guidance",
  "Course and scholarship information",
  "Job and internship opportunities",
  "Student registration and career profiles",
  "Annual subscription registration and payment",
  "Skill development and training programmes",
  "Career counselling and guidance requests",
  "Student success stories and employment achievements",
] as const;

export const INSTITUTE_IMPACT = {
  title: "Expected Impact",
  body:
    "Kavi Institute aims to create a sustainable ecosystem where students get the guidance and support they need to make informed career decisions and improve their employment prospects. Through education guidance, career planning, skill development and employment assistance, the initiative works to reduce the gap between education and employment.",
  network:
    "Our long-term goal is to build a strong network of students, educational institutions, employers and industry professionals who collectively create better career opportunities for students across India.",
  tagline: "Kavi Institute — From Education to Employment.",
} as const;

export const INSTITUTE_ROLES = [
  "Student",
  "Parent / guardian",
  "School / college / university",
  "Employer / recruiter",
  "Training partner",
  "Other",
] as const;

export const INSTITUTE_STAGES = [
  "School (K–12)",
  "Diploma / undergraduate",
  "Postgraduate",
  "PhD / research",
  "Fresh graduate / job seeker",
  "Working professional",
] as const;

export const INSTITUTE_INTEREST_AREAS = [
  "Education & career guidance",
  "Job & employment assistance",
  "Career planning",
  "Skill development & industry readiness",
  "Annual subscription",
  "Institution / employer partnership",
] as const;

export const INSTITUTE_CONTACT = {
  email: "support@kavisolutions.in",
  location: "India · Serving students and institutions across the country",
} as const;
