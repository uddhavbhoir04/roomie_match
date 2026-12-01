"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { LoadError } from "@/components/app/load-error";
import { BoundariesStep } from "@/components/onboarding/steps/boundaries-step";
import { HabitsStep } from "@/components/onboarding/steps/habits-step";
import { InterestsStep } from "@/components/onboarding/steps/interests-step";
import { RoutineStep } from "@/components/onboarding/steps/routine-step";
import { Button } from "@/components/ui/button";
import { useProfileData } from "@/hooks/use-profile-data";
import { useSectionSaves } from "@/hooks/use-section-save";
import { answersFromServer, buildPreferenceDrafts, draftsToPayload, interestsToPayload } from "@/lib/onboarding";
import { ROUTES } from "@/lib/routes";
import { savePreferences, updateLifestyle } from "@/services/lifestyle.service";

import { EditSection } from "./edit-section";
import { ProfileSkeleton } from "./profile-skeleton";

export function LifestyleEditor() {
  const { status, data, error, reload, refresh } = useProfileData();
  const { saving, dirty, markDirty, save, keyFor } = useSectionSaves(refresh);

  if (status === "loading") return <ProfileSkeleton />;
  if (status === "error") return <LoadError message={error} onRetry={reload} />;

  const answers = answersFromServer(data.profile, data.lifestyle, data.preferences);
  const savedKeys = data.preferences.map((p) => p.preferenceKey);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 px-4 py-6 sm:px-6 sm:py-10">
      <Link href={ROUTES.profile} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to profile
      </Link>
      <h1 className="text-3xl font-extrabold text-ink">Lifestyle & preferences</h1>

      {!data.lifestyle ? (
        <section className="rounded-3xl border border-dashed border-ink/15 bg-white p-6 text-center">
          <h2 className="text-lg font-bold text-ink">You haven&apos;t completed the lifestyle questionnaire</h2>
          <p className="mt-1 text-sm text-muted-foreground">Answer it once during setup, then fine-tune it here any time.</p>
          <Button asChild size="lg" className="mt-4">
            <Link href={`${ROUTES.onboarding}?step=3`}>Start the questionnaire</Link>
          </Button>
        </section>
      ) : (
        <>
          <EditSection title="Sleep & routine" formId="edit-routine" saving={saving === "routine"} dirty={dirty.routine}>
            <RoutineStep
              key={keyFor("routine")}
              formId="edit-routine"
              defaultValues={answers.routine ?? {}}
              onDirtyChange={markDirty("routine")}
              onSubmit={(v) =>
                save("routine", async () => {
                  await updateLifestyle(v);
                }, "Routine updated")
              }
            />
          </EditSection>

          <EditSection title="Cleanliness & habits" formId="edit-habits" saving={saving === "habits"} dirty={dirty.habits}>
            <HabitsStep
              key={keyFor("habits")}
              formId="edit-habits"
              defaultValues={answers.habits ?? {}}
              onDirtyChange={markDirty("habits")}
              onSubmit={(v) =>
                save("habits", async () => {
                  await updateLifestyle(v);
                }, "Habits updated")
              }
            />
          </EditSection>

          <EditSection title="Lifestyle & interests" formId="edit-interests" saving={saving === "interests"} dirty={dirty.interests}>
            <InterestsStep
              key={keyFor("interests")}
              formId="edit-interests"
              defaultValues={answers.interests ?? {}}
              onDirtyChange={markDirty("interests")}
              onSubmit={(v) =>
                save("interests", async () => {
                  await updateLifestyle(interestsToPayload(v));
                }, "Interests updated")
              }
            />
          </EditSection>
        </>
      )}

      <EditSection
        id="preferences"
        title="What matters in a roommate"
        description="Importance shapes your matches; non-negotiables filter people out entirely."
        formId="edit-preferences"
        saving={saving === "preferences"}
        dirty={dirty.preferences}
      >
        <BoundariesStep
          key={keyFor("preferences")}
          formId="edit-preferences"
          lockedKeys={savedKeys}
          defaultValues={{ preferences: buildPreferenceDrafts(answers, data.preferences, data.profile.age) }}
          onDirtyChange={markDirty("preferences")}
          onSubmit={(v) =>
            save("preferences", async () => {
              await savePreferences(draftsToPayload(v.preferences));
            }, "Preferences saved")
          }
        />
      </EditSection>
    </div>
  );
}
