import type { Metadata } from "next";

import LegalPage, { type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms & Conditions | Kavi Solutions",
  description:
    "The terms that govern use of the Kavi Solutions website, client portals, fellowship applications, surveys and related services.",
  robots: { index: true, follow: true },
};

const sections: LegalSection[] = [
  {
    title: "Agreement to these terms",
    paragraphs: [
      "These Terms & Conditions govern your access to and use of kavisolutions.in, our client and programme portals, and the content and features made available through them. By using the website, you agree to these terms. If you use the site on behalf of an organisation, you represent that you have authority to bind that organisation.",
      "If you do not agree, please do not use the website.",
    ],
  },
  {
    title: "About us and scope",
    paragraphs: [
      "Kavi Solutions is a digital engineering, product and research studio based in Bengaluru, Karnataka, India. These terms apply to our public website and any portal or programme that links to them.",
      "Paid engagements are governed by a separate proposal, statement of work or master agreement. If those documents conflict with these terms, the signed agreement controls for that engagement.",
    ],
  },
  {
    title: "Eligibility",
    paragraphs: [
      "You must be at least 18 years old and legally capable of entering a binding agreement to use our services. If you are under 18, you may use the website only with the involvement and consent of a parent or legal guardian. You may not use our services if applicable law prohibits you from doing so.",
    ],
  },
  {
    title: "Permitted use of the website",
    paragraphs: [
      "We grant you a limited, revocable, non-exclusive licence to view and use the website for legitimate personal or business purposes. You must not:",
    ],
    bullets: [
      "Use the website for unlawful, fraudulent or deceptive activity, or in breach of these terms.",
      "Attempt to gain unauthorised access to any account, system, network or data, or probe or test security without written permission.",
      "Interfere with the availability or integrity of the website, including through malware, denial-of-service activity or automated traffic that imposes an unreasonable load.",
      "Scrape, harvest or bulk-extract content or personal data without our prior written permission.",
      "Impersonate another person or misrepresent your affiliation with any person or organisation.",
      "Infringe intellectual property or other rights, or use contact forms and portals to send spam or unlawful content.",
    ],
  },
  {
    title: "Accounts and portal access",
    paragraphs: [
      "Where you create an account, you must provide accurate and current information, keep your credentials confidential, and notify us promptly of any unauthorised use. You are responsible for activity under your account.",
      "Portal access is role-based and may be limited, suspended or revoked for security, legal or operational reasons, or for breach of these terms. Do not share access credentials with anyone who is not authorised to use the account.",
    ],
  },
  {
    title: "Services, quotes and proposals",
    paragraphs: [
      "Information on this website is provided for general information and does not constitute an offer, professional advice or a guarantee of availability. Quotes are valid for the period stated and depend on the agreed scope, assumptions, third-party costs and timelines. Changes in scope are handled through a written change request.",
      "Project timelines are estimates unless expressly agreed otherwise. Case studies, metrics and examples describe past work and do not guarantee similar results.",
      "Fellowship, gurukulam and survey applications do not create an employment, partnership or client relationship. Participation is subject to the applicable programme terms, eligibility, capacity and selection. We may accept, decline, defer or withdraw participation at our discretion, subject to applicable law.",
    ],
  },
  {
    title: "Fees and payment",
    paragraphs: [
      "Fees apply only as set out in an agreed proposal, statement of work or invoice. Unless stated otherwise, fees exclude applicable taxes, which are added where required by law. Payment terms, milestones and refunds are set out in the applicable agreement or invoice.",
      "Third-party costs such as licences, hosting, advertising spend, travel and contractor fees are additional unless expressly included. We may suspend work or access for overdue amounts, and may charge interest where permitted by law. Nothing in these terms limits any non-excludable statutory rights.",
    ],
  },
  {
    title: "Intellectual property",
    paragraphs: [
      "The website and its content, including the Kavi Solutions name, logo, text, graphics, designs, interfaces and code, are owned by or licensed to us and are protected by intellectual property laws. You may not copy, modify, distribute, sell or create derivative works from them without our prior written consent, except as allowed by law.",
      "Materials you provide to us remain yours. Ownership of deliverables transfers only as set out in the applicable engagement agreement, ordinarily on full payment. We retain ownership of our pre-existing tools, libraries, methods and know-how, and open-source components remain subject to their own licences.",
      "If you send feedback or suggestions, you permit us to use them without restriction or compensation. We will reference your project or brand publicly only with permission unless an agreement or law allows otherwise.",
    ],
  },
  {
    title: "Confidentiality",
    paragraphs: [
      "Each party agrees to protect the other party's non-public information with reasonable care and to use it only for the purposes of the engagement. These obligations do not apply to information that is public, independently developed, lawfully received from a third party, or required to be disclosed by law, provided notice is given where legally permitted.",
    ],
  },
  {
    title: "Third-party services and links",
    paragraphs: [
      "Our website and services may link to or integrate third-party sites, products and services. We do not control them and are not responsible for their content, availability, security or practices. Your use of a third-party service is governed by its own terms and privacy policy, and you access it at your own risk.",
    ],
  },
  {
    title: "Disclaimers",
    paragraphs: [
      "To the maximum extent permitted by law, the website and its content are provided on an \"as is\" and \"as available\" basis. We do not warrant that the website will be uninterrupted, error-free, secure or free of harmful components, or that content is complete, accurate or current. We do not guarantee that use of the website or our services will achieve any particular outcome.",
      "Nothing in these terms excludes any warranty, condition or right that cannot be excluded under applicable law.",
    ],
  },
  {
    title: "Limitation of liability",
    paragraphs: [
      "To the maximum extent permitted by law, Kavi Solutions is not liable for indirect, incidental, special, consequential or punitive loss, or for loss of profit, revenue, opportunity, goodwill or data, arising from your use of the website or these terms.",
      "Our aggregate liability arising out of or in connection with the website or these terms is limited to the greater of the amount you paid us for the relevant engagement in the twelve months preceding the claim, or INR 10,000. Nothing in these terms limits liability for fraud, wilful misconduct, death or personal injury caused by negligence, or any liability that cannot lawfully be limited.",
    ],
  },
  {
    title: "Indemnity",
    paragraphs: [
      "To the extent permitted by law, you agree to indemnify and hold Kavi Solutions harmless from claims, liabilities, damages, losses and reasonable costs arising from your breach of these terms, misuse of the website, content or materials you provide, or infringement of a third party's rights.",
    ],
  },
  {
    title: "Suspension and termination",
    paragraphs: [
      "We may suspend or terminate your access to the website or a portal if we reasonably believe you have breached these terms, created a security risk, or acted unlawfully. Paid engagements may be terminated in accordance with the applicable agreement.",
      "Provisions that by their nature should survive termination, including intellectual property, confidentiality, disclaimers, limitation of liability, indemnity and governing law, will continue to apply.",
    ],
  },
  {
    title: "Governing law and jurisdiction",
    paragraphs: [
      "These terms are governed by the laws of India. Subject to any mandatory consumer or other statutory rights, the courts at Bengaluru, Karnataka have exclusive jurisdiction over disputes arising out of or in connection with these terms or the website.",
    ],
  },
  {
    title: "Changes to these terms",
    paragraphs: [
      "We may revise these terms from time to time. The updated version will be posted on this page with a new date. Continued use of the website after the effective date constitutes acceptance of the revised terms. Where changes are material, we will provide additional notice on the website or by direct communication where appropriate.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms & Conditions"
      description="These terms govern your use of the Kavi Solutions website, portals and programme applications, and explain the rules that apply to our services."
      lastUpdated="11 December 2026"
      sections={sections}
      contactBlurb="Questions about these terms, a quotation, an invoice or a portal account? Contact our team and we will help."
    />
  );
}
