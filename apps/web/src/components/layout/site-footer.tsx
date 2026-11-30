import Link from "next/link";
import { Mail } from "lucide-react";

import { footerNav, siteConfig } from "@/lib/site-config";

import { Logo } from "./logo";
import { InstagramIcon, LinkedInIcon } from "./social-icons";

const linkClass =
  "rounded text-[0.9375rem] text-ink-soft transition-colors outline-none hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50";

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={linkClass}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-sand">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink-soft">
              {siteConfig.tagline} Lifestyle-based roommate matching, starting
              in {siteConfig.launchCity}.
            </p>
            <div className="mt-5 flex items-center gap-2">
              <a
                href={siteConfig.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="RoomieMatch on Instagram (opens in a new tab)"
                className="grid size-10 place-items-center rounded-full bg-white text-ink shadow-soft transition-colors outline-none hover:text-coral-ink focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <InstagramIcon className="size-[1.125rem]" />
              </a>
              <a
                href={siteConfig.social.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="RoomieMatch on LinkedIn (opens in a new tab)"
                className="grid size-10 place-items-center rounded-full bg-white text-ink shadow-soft transition-colors outline-none hover:text-coral-ink focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <LinkedInIcon className="size-[1.125rem]" />
              </a>
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                aria-label="Email RoomieMatch"
                className="grid size-10 place-items-center rounded-full bg-white text-ink shadow-soft transition-colors outline-none hover:text-coral-ink focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Mail className="size-[1.125rem]" aria-hidden="true" />
              </a>
            </div>
          </div>
          <FooterColumn title="Product" links={footerNav.product} />
          <FooterColumn title="Company" links={footerNav.company} />
          <FooterColumn title="Legal" links={footerNav.legal} />
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {siteConfig.copyrightYear} {siteConfig.name}. All rights reserved.
          </p>
          <p>Made in Mumbai, for people sharing homes across India.</p>
        </div>
      </div>
    </footer>
  );
}
