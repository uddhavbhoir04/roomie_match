import { passwordStrength } from "@/lib/validation";
import { cn } from "@/lib/utils";

const COLORS = ["bg-ink/15", "bg-destructive", "bg-coral", "bg-lavender-ink", "bg-green"];

export function PasswordStrength({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  if (!password) return null;
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1.5 rounded-full transition-colors", score >= i ? COLORS[score] : "bg-ink/10")} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Password strength: <span className="font-semibold text-ink">{label}</span>
      </p>
    </div>
  );
}
