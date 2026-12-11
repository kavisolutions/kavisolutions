import type { Metadata } from "next";

import LegalPage, { type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy | Kavi Solutions",
  description:
    "How Kavi Solutions collects, uses, shares and protects personal data across our website, client portals, fellowship applications and services.",
  robots: { index: true, follow: true },
};

const sections: LegalSection[] = [
  {
    title: "Who we are",
    paragraphs: [
      "Kavi Solutions is a digital engineering, product and research studio based in Bengaluru, Karnataka, India. We build web, mobile, product design, growth, AI and research programmes for clients worldwide, and run fellowship, survey and certificate initiatives.",
      "This policy explains how we handle personal data when you visit kavisolutions.in, contact us, apply to a programme, use a client portal or otherwise interact with our services. It applies to our public website and to services that link to it, unless a separate notice applies.",
    ],
  },
  {
    title: "Information we collect",
    paragraphs: [
      "We collect information you provide directly, information generated when you use our services, and limited technical information from your browser or device.",
    ],
    bullets: [
      "Contact and enquiry details: name, email address, phone number, company, role, project requirements, budget and the content of messages you send through our forms, email or support channels.",
      "Account and portal details: name, email address, authentication identifiers, role and permissions, and activity records needed to operate and secure client, fellow and surveyor portals.",
      "Programme details: fellowship applications, survey responses, onboarding information, and any documents you choose to upload. Identity or payment details are collected only when a programme requires them, through an appropriate channel.",
      "Service and transaction details: proposals, statements of work, invoices, project updates, correspondence and issued certificates.",
      "Technical details: IP address, browser and device type, operating system, pages viewed, referring pages, timestamps and server logs. We may derive an approximate location from your IP address.",
      "Local storage and cookies: preferences such as theme choice, and security or session identifiers needed to keep you signed in and protect forms.",
    ],
  },
  {
    title: "How we use information",
    paragraphs: ["We use personal data for the following purposes:"],
    bullets: [
      "To respond to enquiries, prepare quotes and discuss potential engagements.",
      "To deliver, administer and support contracted services, including project communication, invoicing and record-keeping.",
      "To operate accounts and portals, verify certificates, and manage fellowship, survey and other programme participation.",
      "To send service-related messages. We send marketing communications only where permitted, and you can opt out at any time.",
      "To secure our systems, detect misuse, debug issues, maintain backups and improve the quality and performance of our services.",
      "To comply with legal, tax, accounting and regulatory obligations, enforce our terms and resolve disputes.",
    ],
  },
  {
    title: "Legal bases for processing",
    paragraphs: [
      "Where India's Digital Personal Data Protection Act, 2023 or the EU/UK General Data Protection Regulation applies, we rely on one or more of the following bases: your consent; performance of a contract or steps taken at your request before entering a contract; our legitimate interests in operating, securing and improving our services and responding to business enquiries; and compliance with legal obligations.",
      "Where we rely on consent, you may withdraw it at any time without affecting processing that already took place. Where we rely on legitimate interests, you may object to that processing. We balance those interests against your rights and expectations.",
    ],
  },
  {
    title: "How we share information",
    paragraphs: [
      "We do not sell personal data. We share it only as needed for the purposes described in this policy:",
    ],
    bullets: [
      "With service providers and processors that host our infrastructure, deliver email, provide analytics, process payments, support communications, or help us operate our business, under confidentiality and data-protection obligations.",
      "With professional advisers, contractors and delivery partners engaged to perform agreed work, limited to what they need to know.",
      "With authorities, courts or other parties where required by law, or where we believe disclosure is necessary to protect rights, safety or the integrity of our services.",
      "With a successor entity in connection with a merger, acquisition or transfer of assets, subject to appropriate notice and safeguards.",
      "With your direction or consent.",
      "Some providers may process data outside India. Where required, we use appropriate safeguards under applicable law for those transfers.",
    ],
  },
  {
    title: "Cookies and local storage",
    paragraphs: [
      "We use essential cookies and browser local storage for sign-in, security, form protection and preference handling such as light or dark theme. We currently do not use advertising cookies on our public website.",
      "If we introduce additional analytics or marketing tools, we will update this policy and, where required, request consent before using non-essential cookies. You can block or clear cookies in your browser settings, but some features may stop working.",
    ],
  },
  {
    title: "Retention",
    paragraphs: [
      "We keep personal data only for as long as needed for the purposes described in this policy, including the duration of a contract, support and warranty periods, and legal, tax, accounting and dispute-resolution requirements. Fellowship and survey application records are kept for the consideration period described when you apply, or until you ask us to withdraw them.",
      "Server logs and security records are kept for shorter operational periods. When data is no longer needed, we delete it or anonymise it so it can no longer be linked to you.",
    ],
  },
  {
    title: "Security",
    paragraphs: [
      "We use technical and organisational measures designed to protect personal data, including encryption in transit, access controls, least-privilege permissions, monitoring and backups. No method of transmission or storage over the internet is completely secure.",
      "If you believe your information or an account has been compromised, contact us promptly so we can investigate.",
    ],
  },
  {
    title: "Your rights",
    paragraphs: [
      "Subject to applicable law, you may have the right to access personal data we hold about you, request correction, request deletion or erasure, restrict or object to certain processing, receive a portable copy where applicable, and withdraw consent.",
      "You may also have the right to complain to the Data Protection Board of India or your local supervisory authority. To exercise a right, email us using the contact details below. We may need to verify your identity, and we will respond within the period required by law.",
      "Please do not submit another person's personal data without their permission.",
    ],
  },
  {
    title: "Children",
    paragraphs: [
      "Our website and services are not directed to children under 18. We do not knowingly collect personal data from children. If you believe a child has provided personal data to us, please contact us and we will take appropriate steps to delete it.",
    ],
  },
  {
    title: "Third-party links",
    paragraphs: [
      "Our website may link to third-party sites, apps and services. Their privacy policies apply to their own processing, and we are not responsible for their practices. We encourage you to review those policies before sharing personal data.",
    ],
  },
  {
    title: "Changes to this policy",
    paragraphs: [
      "We may update this policy to reflect changes in our services, technology or legal requirements. We will post the revised version on this page and update the date above. Where changes are material, we will provide additional notice on the website or by direct communication where appropriate.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      description="This policy explains what personal data Kavi Solutions collects, why we collect it, how we share it and the choices and rights available to you."
      lastUpdated="11 December 2026"
      sections={sections}
      contactBlurb="For privacy questions, access or deletion requests, or concerns about how your data is handled, contact our team and we will route your request to the right person."
    />
  );
}
