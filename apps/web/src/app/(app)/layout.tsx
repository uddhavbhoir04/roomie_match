import { AppHeader } from "@/components/app/app-header";
import { AuthBootstrap } from "@/components/providers/auth-bootstrap";
import { ProtectedRoute } from "@/components/providers/protected-route";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AuthBootstrap />
      <ProtectedRoute>
        <AppHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
      </ProtectedRoute>
    </div>
  );
}
