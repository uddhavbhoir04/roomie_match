import { Suspense } from "react";

import { AppHeader } from "@/components/app/app-header";
import { PageLoader } from "@/components/app/page-loader";
import { AuthBootstrap } from "@/components/providers/auth-bootstrap";
import { ProtectedRoute } from "@/components/providers/protected-route";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AuthBootstrap />
      {/* Dynamic routes (/discover/profile/[userId], /matches/[matchId]) only know their pathname at
          request time; Cache Components needs a boundary around the hooks that read it. */}
      <Suspense fallback={<PageLoader label="Loading your account…" />}>
        <ProtectedRoute>
          <AppHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
        </ProtectedRoute>
      </Suspense>
    </div>
  );
}
