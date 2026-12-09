import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/**
 * Displays a compact verification badge ONLY when backend status is confirmed APPROVED.
 * Never claims complete background verification.
 */
export function VerifiedBadge({ className = "" }) {
  return (
    <Badge
      variant="success"
      title="Identity document reviewed by RoomieMatch"
      className={`inline-flex items-center gap-1 text-xs font-semibold ${className}`.trim()}
    >
      <ShieldCheck className="size-3.5" aria-hidden="true" />
      Verified
    </Badge>
  );
}
