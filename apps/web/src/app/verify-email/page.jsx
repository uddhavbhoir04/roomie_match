import { Suspense } from "react";
import { PageLoader } from "@/components/app/page-loader";
import { SiteShell } from "@/components/layout/site-shell";
import { AuthBootstrap } from "@/components/providers/auth-bootstrap";
import { VerifyEmailScreen } from "@/components/trust/verify-email-screen";

export const metadata = { title: "Verify email" };

export default function VerifyEmailPage() {
  return (
    <SiteShell>
      <AuthBootstrap />
      <div className="container-page py-12 sm:py-16">
        <Suspense fallback={<PageLoader label="Loading email verification…" />}>
          <VerifyEmailScreen />
        </Suspense>
      </div>
    </SiteShell>
  );
}
