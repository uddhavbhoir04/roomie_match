import { AuthBootstrap } from "@/components/providers/auth-bootstrap";

import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Restores the session on public pages too, so signed-in users don't look logged out here. */}
      <AuthBootstrap />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
