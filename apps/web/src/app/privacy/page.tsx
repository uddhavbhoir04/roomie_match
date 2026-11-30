import type { Metadata } from "next";

import { SimplePage } from "@/components/layout/simple-page";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How RoomieMatch will handle your personal data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <SimplePage
      eyebrow="Legal"
      title="Privacy Policy"
      status="Draft — final policy before launch"
      intro={`${siteConfig.name} does not collect accounts or personal profiles yet. This page summarises the principles our full privacy policy will follow, in line with India's Digital Personal Data Protection Act, 2023.`}
    >
      <h2>Our principles</h2>
      <ul>
        <li>We collect only what we need to help you find a compatible roommate.</li>
        <li>You control what is visible on your profile.</li>
        <li>Identity documents, if you choose to verify, are processed by a verification partner and are never shown on your profile.</li>
        <li>Your exact address is never shown publicly.</li>
        <li>You can request a copy of your data or delete your account at any time.</li>
      </ul>
    </SimplePage>
  );
}
