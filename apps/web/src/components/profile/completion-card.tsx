import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";

import { CompatibilityRing } from "@/components/roommate/compatibility-ring";
import { SECTION_STEP } from "@/lib/onboarding";
import { ROUTES } from "@/lib/routes";
import type { Completion } from "@/schemas/api";

interface CompletionCardProps {
  completion: Completion;
  /** Called instead of linking when rendered inside onboarding. */
  onGoToStep?: (step: number) => void;
}

export function CompletionCard({ completion, onGoToStep }: CompletionCardProps) {
  const done = completion.completionPercentage >= 100;
  return (
    <section aria-labelledby="completion-title" className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6">
      <div className="flex items-center gap-4">
        <CompatibilityRing value={completion.completionPercentage} size={72} label="profile complete" />
        <div>
          <h2 id="completion-title" className="text-lg font-bold text-ink">
            {done ? "Your profile is complete" : "Profile completion"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {done ? "You're ready for matching when it launches." : "Complete every section to be ready for matching."}
          </p>
        </div>
      </div>
      <ul className="mt-5 space-y-2">
        {completion.sections.map((s) => {
          const step = SECTION_STEP[s.key] ?? 1;
          const content = (
            <>
              {s.completed ? (
                <CheckCircle2 className="size-5 shrink-0 text-green" aria-hidden="true" />
              ) : (
                <Circle className="size-5 shrink-0 text-ink/25" aria-hidden="true" />
              )}
              <span className="flex-1 text-sm font-medium text-ink">{s.label}</span>
              <span className="text-xs text-muted-foreground">{s.weight}%</span>
              {!s.completed ? <ArrowRight className="size-4 text-coral-ink" aria-hidden="true" /> : null}
            </>
          );
          const cls = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left";
          return (
            <li key={s.key}>
              {s.completed ? (
                <div className={`${cls} bg-green-tint/50`}>
                  {content}
                  <span className="sr-only">completed</span>
                </div>
              ) : onGoToStep ? (
                <button type="button" onClick={() => onGoToStep(step)} className={`${cls} bg-sand transition-colors hover:bg-coral-tint focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none`}>
                  {content}
                  <span className="sr-only">incomplete — go to step {step}</span>
                </button>
              ) : (
                <Link href={`${ROUTES.onboarding}?step=${step}`} className={`${cls} bg-sand transition-colors hover:bg-coral-tint focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none`}>
                  {content}
                  <span className="sr-only">incomplete — complete it</span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
