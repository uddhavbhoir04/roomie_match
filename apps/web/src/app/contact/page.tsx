import type { Metadata } from "next";

import { SimplePage } from "@/components/layout/simple-page";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the RoomieMatch team.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <SimplePage
      eyebrow="Contact"
      title="Say hello"
      intro="Questions, partnership ideas or feedback on what you'd want from a roommate app — we'd love to hear from you."
    >
      <p>
        Email:{" "}
        <a
          href={`mailto:${siteConfig.contactEmail}`}
          className="font-medium text-coral-ink underline underline-offset-4"
        >
          {siteConfig.contactEmail}
        </a>
      </p>
    </SimplePage>
  );
}
