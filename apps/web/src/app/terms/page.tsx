import type { Metadata } from "next";

import { SimplePage } from "@/components/layout/simple-page";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms of use for RoomieMatch.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <SimplePage
      eyebrow="Legal"
      title="Terms of Use"
      status="Draft — final terms before launch"
      intro={`${siteConfig.name} is in early development. Full terms of use will be published before accounts open.`}
    >
      <h2>In short</h2>
      <ul>
        <li>Be honest in your profile and respectful in every conversation.</li>
        <li>Compatibility scores are guidance, not a guarantee.</li>
        <li>Always meet in a safe, public place first and visit a property in person before paying anything.</li>
        <li>We may remove profiles that break our community guidelines.</li>
      </ul>
    </SimplePage>
  );
}
