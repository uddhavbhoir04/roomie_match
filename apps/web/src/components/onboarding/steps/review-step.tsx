"use client";

import { BedDouble, MapPin, SlidersHorizontal, Sparkles, UserRound, Palette } from "lucide-react";

import { PreferencesList } from "@/components/profile/preferences-list";
import { CompletionCard } from "@/components/profile/completion-card";
import { SummaryCard } from "@/components/profile/summary-card";
import { Skeleton } from "@/components/ui/skeleton";
import { STEP_FORM_ID } from "@/hooks/use-step-form";
import { basicRows, habitsRows, interestsRows, locationRows, routineRows } from "@/lib/summaries";
import type { Completion } from "@/schemas/api";
import type { OnboardingAnswers } from "@/store/onboarding-store";

interface ReviewStepProps {
  answers: OnboardingAnswers;
  completion: Completion | null;
  onEdit: (step: number) => void;
  onFinish: () => Promise<void>;
}

export function ReviewStep({ answers, completion, onEdit, onFinish }: ReviewStepProps) {
  const prefs = (answers.boundaries?.preferences ?? []).filter((p) => p.enabled);

  return (
    <form
      id={STEP_FORM_ID}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void onFinish();
      }}
      className="space-y-4"
    >
      {completion ? <CompletionCard completion={completion} onGoToStep={onEdit} /> : <Skeleton className="h-64 rounded-3xl" />}

      <SummaryCard title="About you" icon={UserRound} rows={basicRows(answers.basic)} onEdit={() => onEdit(1)} />
      <SummaryCard title="Location & budget" icon={MapPin} rows={locationRows(answers.location)} onEdit={() => onEdit(2)} />
      <SummaryCard title="Sleep & routine" icon={BedDouble} rows={routineRows(answers.routine)} onEdit={() => onEdit(3)} />
      <SummaryCard title="Cleanliness & habits" icon={Sparkles} rows={habitsRows(answers.habits)} onEdit={() => onEdit(4)} />
      <SummaryCard title="Lifestyle & interests" icon={Palette} rows={interestsRows(answers.interests)} onEdit={() => onEdit(5)} />

      <section aria-label="What matters most" className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2.5 text-lg font-bold text-ink">
            <span className="grid size-9 place-items-center rounded-xl bg-coral-tint text-coral-ink">
              <SlidersHorizontal className="size-4.5" aria-hidden="true" />
            </span>
            What matters most
          </h2>
          <button type="button" onClick={() => onEdit(6)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-coral-ink hover:bg-sand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" aria-label="Edit what matters most">
            Edit
          </button>
        </div>
        <PreferencesList items={prefs} />
      </section>
    </form>
  );
}
