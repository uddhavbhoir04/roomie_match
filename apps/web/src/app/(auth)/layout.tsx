import { Check } from "lucide-react";
import { Suspense } from "react";

import { Logo } from "@/components/layout/logo";
import { AuthBootstrap } from "@/components/providers/auth-bootstrap";
import { GuestRedirect } from "@/components/providers/guest-route";
import { siteConfig } from "@/lib/site-config";

const points = [
  "Match on sleep, cleanliness, food, guests and more",
  "Mark what's non-negotiable — we'll respect it",
  "Free to use, starting in Mumbai",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <AuthBootstrap />
      <Suspense fallback={null}>
        <GuestRedirect />
      </Suspense>

      {/* Brand panel (desktop) */}
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-coral/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-lavender/25 blur-3xl" />
        <Logo className="relative text-white [&_span_span]:text-coral" />
        <div className="relative max-w-md">
          <p className="font-heading text-4xl leading-tight font-extrabold">{siteConfig.tagline}</p>
          <ul className="mt-8 space-y-4">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-white/85">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-white/10">
                  <Check className="size-3.5 text-coral" aria-hidden="true" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/60">© {siteConfig.copyrightYear} {siteConfig.name}</p>
      </aside>

      <main id="main" className="flex flex-col px-4 py-6 sm:px-8 lg:px-12">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
