"use client";
import Link from "next/link";
import { ArrowRight, BedDouble, HeartHandshake, LogOut, Palette, SlidersHorizontal, Sparkles } from "lucide-react";
import { LoadError } from "@/components/app/load-error";
import { Button } from "@/components/ui/button";
import { useLogout } from "@/hooks/use-logout";
import { useProfileData } from "@/hooks/use-profile-data";
import { useResource } from "@/hooks/use-resource";
import { answersFromServer } from "@/lib/onboarding";
import { ROUTES } from "@/lib/routes";
import { habitsRows, interestsRows, routineRows } from "@/lib/summaries";
import { getMyVerification } from "@/services/verification.service";
import { useAuthStore } from "@/store/auth-store";
import { CompletionCard } from "./completion-card";
import { PreferencesList } from "./preferences-list";
import { ProfileHeader } from "./profile-header";
import { ProfileSkeleton } from "./profile-skeleton";
import { SummaryCard } from "./summary-card";
export function ProfileDashboard() {
    const { status, data, error, reload } = useProfileData();
    const { logout, pending } = useLogout();
    const authUser = useAuthStore((s) => s.user);
    const verification = useResource(authUser?.id ?? null, (signal) => getMyVerification(signal));
    if (status === "loading")
        return <ProfileSkeleton />;
    if (status === "error")
        return <LoadError message={error} onRetry={reload}/>;
    const { profile, lifestyle, preferences, completion } = data;
    const answers = answersFromServer(profile, lifestyle, preferences);
    const prefItems = preferences.map((p) => ({
        key: p.preferenceKey,
        value: p.preferenceValue,
        importanceLevel: p.importanceLevel,
        isNonNegotiable: p.isNonNegotiable,
    }));
    const incomplete = completion.completionPercentage < 100;
    return (<div className="container-page max-w-5xl space-y-5 py-6 sm:py-10">
      {incomplete ? (<div className="flex flex-col gap-3 rounded-2xl bg-coral-tint px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink">
            <strong className="font-semibold">Your profile is {completion.completionPercentage}% complete.</strong> Finish it to be ready for matching.
          </p>
          <Button asChild size="lg" variant="dark" className="shrink-0">
            <Link href={ROUTES.onboarding}>
              Continue setup
              <ArrowRight data-icon="inline-end" aria-hidden="true"/>
            </Link>
          </Button>
        </div>) : null}

      <ProfileHeader
        profile={profile}
        isIdentityVerified={verification.status === "ready" && verification.data.status === "APPROVED"}
        isEmailVerified={Boolean(authUser?.isEmailVerified)}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="space-y-5">
          <CompletionCard completion={completion}/>

          <section aria-labelledby="matching-cta" className="rounded-3xl bg-ink p-6 text-white">
            <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-lavender">
              <HeartHandshake className="size-5" aria-hidden="true"/>
            </span>
            <h2 id="matching-cta" className="mt-4 text-lg font-bold">
              {incomplete ? "Matching unlocks at 100%" : "Find your flatmate"}
            </h2>
            <p className="mt-1.5 text-sm text-white/75">
              {incomplete
            ? "Finish your profile and we'll show you people who fit your lifestyle, budget and neighbourhoods."
            : "See people who fit your lifestyle, budget and neighbourhoods — ranked by compatibility."}
            </p>
            {incomplete ? null : (<Button asChild size="lg" className="mt-4">
                <Link href={ROUTES.discover}>
                  Start discovering
                  <ArrowRight data-icon="inline-end" aria-hidden="true"/>
                </Link>
              </Button>)}
          </section>

          <Button type="button" variant="outline" size="lg" className="w-full bg-white" onClick={() => void logout()} disabled={pending}>
            <LogOut data-icon="inline-start" aria-hidden="true"/>
            {pending ? "Logging out…" : "Log out"}
          </Button>
        </div>

        <div className="space-y-5">
          {lifestyle ? (<>
              <SummaryCard title="Sleep & routine" icon={BedDouble} rows={routineRows(answers.routine)} editHref={ROUTES.editLifestyle}/>
              <SummaryCard title="Cleanliness & habits" icon={Sparkles} rows={habitsRows(answers.habits)} editHref={ROUTES.editLifestyle}/>
              <SummaryCard title="Lifestyle & interests" icon={Palette} rows={interestsRows(answers.interests)} editHref={ROUTES.editLifestyle}/>
            </>) : (<section className="rounded-3xl border border-dashed border-ink/15 bg-white p-6 text-center">
              <h2 className="text-lg font-bold text-ink">Your lifestyle questionnaire is empty</h2>
              <p className="mt-1 text-sm text-muted-foreground">It&apos;s the heart of matching — sleep, cleanliness, guests and more.</p>
              <Button asChild size="lg" className="mt-4">
                <Link href={`${ROUTES.onboarding}?step=3`}>Start the questionnaire</Link>
              </Button>
            </section>)}

          <section aria-labelledby="prefs-title" className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="prefs-title" className="flex items-center gap-2.5 text-lg font-bold text-ink">
                <span className="grid size-9 place-items-center rounded-xl bg-coral-tint text-coral-ink">
                  <SlidersHorizontal className="size-4.5" aria-hidden="true"/>
                </span>
                What matters in a roommate
              </h2>
              <Button asChild variant="ghost" size="sm" className="text-coral-ink">
                <Link href={`${ROUTES.editLifestyle}#preferences`}>Edit</Link>
              </Button>
            </div>
            <PreferencesList items={prefItems} emptyText="You haven't told us what matters yet."/>
          </section>
        </div>
      </div>
    </div>);
}
