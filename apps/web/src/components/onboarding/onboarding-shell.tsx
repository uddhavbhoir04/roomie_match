"use client";

import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { STEP_FORM_ID } from "@/hooks/use-step-form";
import { TOTAL_STEPS } from "@/lib/onboarding";

interface OnboardingShellProps {
  step: number;
  title: string;
  description: string;
  submitting: boolean;
  onBack?: () => void;
  continueLabel?: string;
  /** "save" = step persists to the server; "draft" = kept on this device until step 5. */
  saveHint?: string;
  children: React.ReactNode;
}

/** Progress, header and Back/Continue footer. The step's <form id={STEP_FORM_ID}> is submitted by Continue. */
export function OnboardingShell({ step, title, description, submitting, onBack, continueLabel, saveHint, children }: OnboardingShellProps) {
  const reduce = useReducedMotion();
  const pct = Math.round((step / TOTAL_STEPS) * 100);
  const isLast = step === TOTAL_STEPS;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-6 pb-32 sm:px-6 sm:pt-10 md:pb-16">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-coral-ink">
            Step {step} of {TOTAL_STEPS}
          </span>
          <span className="text-muted-foreground">{pct}%</span>
        </div>
        <Progress value={pct} aria-label={`Onboarding progress: step ${step} of ${TOTAL_STEPS}`} className="h-2 bg-sand [&>[data-slot=progress-indicator]]:bg-coral" />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={step}
          initial={reduce ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -16 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          aria-labelledby="step-title"
          className="mt-8"
        >
          <h1 id="step-title" className="text-[1.75rem] leading-tight font-extrabold text-ink sm:text-4xl" tabIndex={-1}>
            {title}
          </h1>
          <p className="mt-2 text-base text-muted-foreground sm:text-lg">{description}</p>
          <div className="mt-8">{children}</div>
        </motion.section>
      </AnimatePresence>

      {/* Sticky on mobile, inline on desktop */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-cream/95 px-4 py-3 backdrop-blur-md md:static md:mt-10 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {onBack ? (
            <Button type="button" variant="outline" size="xl" className="bg-white px-5" onClick={onBack} disabled={submitting}>
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Back
            </Button>
          ) : null}
          <Button type="submit" form={STEP_FORM_ID} size="xl" className="flex-1 md:ml-auto md:flex-none md:min-w-48" disabled={submitting}>
            {submitting ? <Loader2 className="animate-spin" data-icon="inline-start" aria-hidden="true" /> : null}
            {submitting ? "Saving…" : (continueLabel ?? (isLast ? "Finish profile" : "Continue"))}
            {!submitting ? isLast ? <Check data-icon="inline-end" aria-hidden="true" /> : <ArrowRight data-icon="inline-end" aria-hidden="true" /> : null}
          </Button>
        </div>
        {saveHint ? <p className="mx-auto mt-2 max-w-2xl text-center text-xs text-muted-foreground md:text-right">{saveHint}</p> : null}
      </div>
    </div>
  );
}
