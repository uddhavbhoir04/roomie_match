import { SiteShell } from "@/components/layout/site-shell";
import { SafetyScreen } from "@/components/trust/safety-screen";

export const metadata = { title: "Safety guidelines" };

export default function SafetyPage() {
  return (
    <SiteShell>
      <SafetyScreen />
    </SiteShell>
  );
}
