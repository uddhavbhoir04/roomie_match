"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { LoadError } from "@/components/app/load-error";
import { BasicInfoStep } from "@/components/onboarding/steps/basic-info-step";
import { LocationBudgetStep } from "@/components/onboarding/steps/location-budget-step";
import { useProfileData } from "@/hooks/use-profile-data";
import { useSectionSaves } from "@/hooks/use-section-save";
import { answersFromServer, basicToPayload, locationToPayload } from "@/lib/onboarding";
import { ROUTES } from "@/lib/routes";
import { getMe } from "@/services/auth.service";
import { updateMyProfile } from "@/services/profile.service";

import { EditSection } from "./edit-section";
import { NameForm } from "./name-form";
import { ProfileSkeleton } from "./profile-skeleton";

export function ProfileEditor() {
  const { status, data, error, reload, refresh } = useProfileData();
  const { saving, dirty, markDirty, save, keyFor } = useSectionSaves(refresh);

  if (status === "loading") return <ProfileSkeleton />;
  if (status === "error") return <LoadError message={error} onRetry={reload} />;

  const answers = answersFromServer(data.profile, data.lifestyle, data.preferences);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 px-4 py-6 sm:px-6 sm:py-10">
      <Link href={ROUTES.profile} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to profile
      </Link>
      <h1 className="text-3xl font-extrabold text-ink">Edit profile</h1>

      <EditSection title="Your name" formId="edit-name" saving={saving === "name"} dirty={dirty.name}>
        <NameForm
          key={keyFor("name")}
          formId="edit-name"
          defaultValues={{ fullName: data.profile.fullName }}
          onDirtyChange={markDirty("name")}
          onSubmit={(v) =>
            save("name", async () => {
              await updateMyProfile({ fullName: v.fullName.trim() });
              await getMe(); // keep the header name in sync
            }, "Name updated")
          }
        />
      </EditSection>

      <EditSection title="About you" description="Age, work, bio and food preference." formId="edit-basic" saving={saving === "basic"} dirty={dirty.basic}>
        <BasicInfoStep
          key={keyFor("basic")}
          formId="edit-basic"
          defaultValues={answers.basic ?? {}}
          onDirtyChange={markDirty("basic")}
          onSubmit={(v) =>
            save("basic", async () => {
              await updateMyProfile(basicToPayload(v));
            }, "Profile updated")
          }
        />
      </EditSection>

      <EditSection id="location" title="Location & budget" description="Where you want to live, budget and move-in date." formId="edit-location" saving={saving === "location"} dirty={dirty.location}>
        <LocationBudgetStep
          key={keyFor("location")}
          formId="edit-location"
          defaultValues={answers.location ?? {}}
          onDirtyChange={markDirty("location")}
          onSubmit={(v) =>
            save("location", async () => {
              await updateMyProfile(locationToPayload(v));
            }, "Location & budget updated")
          }
        />
      </EditSection>
    </div>
  );
}
