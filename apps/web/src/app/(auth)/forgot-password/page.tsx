import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Forgot password",
  robots: { index: false, follow: true },
};

export default function ForgotPasswordPage() {
  return (
    <div className="text-center sm:text-left">
      <span className="inline-grid size-14 place-items-center rounded-2xl bg-lavender-tint text-lavender-ink">
        <KeyRound className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-6 text-sm font-semibold tracking-wide text-coral-ink uppercase">Coming soon</p>
      <h1 className="mt-2 text-3xl font-extrabold text-ink">Password reset</h1>
      <p className="mt-3 text-muted-foreground">
        Self-service password reset isn&apos;t available yet. If you&apos;re locked out, email{" "}
        <a href={`mailto:${siteConfig.contactEmail}`} className="font-medium text-coral-ink underline underline-offset-4">
          {siteConfig.contactEmail}
        </a>{" "}
        from your registered address and we&apos;ll help.
      </p>
      <Button asChild size="xl" variant="outline" className="mt-8 bg-white">
        <Link href="/login">
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Back to login
        </Link>
      </Button>
    </div>
  );
}
