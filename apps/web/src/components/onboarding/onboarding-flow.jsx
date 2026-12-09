"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageLoader } from "@/components/app/page-loader";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/errors";
import { answersFromServer, basicToPayload, buildPreferenceDrafts, draftsToPayload, interestsToPayload, lifestyleCreatePayload, locationToPayload, ONBOARDING_STEPS, TOTAL_STEPS, } from "@/lib/onboarding";
import { HOME_ROUTE, ROUTES } from "@/lib/routes";
import { basicInfoSchema, boundariesSchema, habitsSchema, interestsSchema, locationBudgetSchema, routineSchema, } from "@/schemas/onboarding";
import { getMyLifestyle, getPreferences, saveLifestyle, savePreferences, updateLifestyle } from "@/services/lifestyle.service";
import { getCompletion, getMyProfile, updateMyProfile } from "@/services/profile.service";
import { useAuthStore } from "@/store/auth-store";
import { clearOnboardingDraft, useOnboardingStore } from "@/store/onboarding-store";
import { OnboardingShell } from "./onboarding-shell";
import { BasicInfoStep } from "./steps/basic-info-step";
import { BoundariesStep } from "./steps/boundaries-step";
import { HabitsStep } from "./steps/habits-step";
import { InterestsStep } from "./steps/interests-step";
import { LocationBudgetStep } from "./steps/location-budget-step";
import { ReviewStep } from "./steps/review-step";
import { RoutineStep } from "./steps/routine-step";
/** First step whose answers don't pass validation (7 = everything done → review). */
export function firstIncompleteStep(a) {
    const checks = [
        basicInfoSchema.safeParse(a.basic).success,
        locationBudgetSchema.safeParse(a.location).success,
        routineSchema.safeParse(a.routine).success,
        habitsSchema.safeParse(a.habits).success,
        interestsSchema.safeParse(a.interests).success,
        boundariesSchema.safeParse(a.boundaries).success,
    ];
    const idx = checks.indexOf(false);
    return idx === -1 ? TOTAL_STEPS : idx + 1;
}
export function OnboardingFlow() {
    const user = useAuthStore((s) => s.user);
    const router = useRouter();
    const params = useSearchParams();
    const answers = useOnboardingStore((s) => s.answers);
    const furthestStep = useOnboardingStore((s) => s.furthestStep);
    const [ready, setReady] = useState(false);
    const [loadError, setLoadError] = useState(null);
    const [attempt, setAttempt] = useState(0);
    const [server, setServer] = useState({ hasLifestyle: false, savedPreferenceKeys: [], age: null });
    const [completion, setCompletion] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [dirty, setDirty] = useState(false);
    /** Set when finishing: stops the URL guard from fighting the redirect after the draft is cleared. */
    const leavingRef = useRef(false);
    const requested = Number(params.get("step"));
    const step = Number.isInteger(requested) && requested >= 1 && requested <= TOTAL_STEPS ? requested : null;
    /* ---------- load server state + local draft ---------- */
    useEffect(() => {
        if (!user)
            return;
        let cancelled = false;
        (async () => {
            await useOnboardingStore.persist.rehydrate();
            const store = useOnboardingStore.getState();
            store.setOwner(user.id);
            const [profile, lifestyle, preferences, completionData] = await Promise.all([
                getMyProfile(),
                getMyLifestyle(),
                getPreferences(),
                getCompletion(),
            ]);
            if (cancelled)
                return;
            store.mergeAnswers(answersFromServer(profile, lifestyle, preferences));
            setServer({
                hasLifestyle: lifestyle !== null,
                savedPreferenceKeys: preferences.map((p) => p.preferenceKey),
                age: profile.age,
            });
            setCompletion(completionData);
            const resumeAt = firstIncompleteStep(useOnboardingStore.getState().answers);
            store.reachStep(resumeAt);
            setReady(true);
        })().catch((error) => {
            if (!cancelled)
                setLoadError(errorMessage(error));
        });
        return () => {
            cancelled = true;
        };
    }, [user, attempt]);
    /* ---------- keep the URL step within reach ---------- */
    useEffect(() => {
        if (!ready || leavingRef.current)
            return;
        const resumeAt = firstIncompleteStep(useOnboardingStore.getState().answers);
        if (step === null) {
            router.replace(`${ROUTES.onboarding}?step=${resumeAt}`);
        }
        else if (step > furthestStep) {
            router.replace(`${ROUTES.onboarding}?step=${Math.min(furthestStep, resumeAt)}`);
        }
    }, [ready, step, furthestStep, router]);
    /* ---------- warn before leaving with unsaved edits ---------- */
    useEffect(() => {
        if (!dirty)
            return;
        const handler = (e) => {
            e.preventDefault();
        };
        window.addEventListener("beforeunload", handler);
        return () => window.removeEventListener("beforeunload", handler);
    }, [dirty]);
    const goTo = useCallback((target) => {
        setDirty(false);
        useOnboardingStore.getState().reachStep(target);
        router.push(`${ROUTES.onboarding}?step=${target}`);
        window.scrollTo({ top: 0 });
        requestAnimationFrame(() => document.getElementById("step-title")?.focus({ preventScroll: true }));
    }, [router]);
    /** Runs a step's save, then advances. Errors propagate to the step form (field errors / toast). */
    const runStep = useCallback(async (work, next) => {
        setSubmitting(true);
        try {
            await work();
            goTo(next);
        }
        finally {
            setSubmitting(false);
        }
    }, [goTo]);
    // Refresh completion whenever the review step is shown.
    useEffect(() => {
        if (ready && step === TOTAL_STEPS) {
            getCompletion().then(setCompletion).catch(() => undefined);
        }
    }, [ready, step]);
    const save = useOnboardingStore.getState().saveAnswers;
    const handlers = useMemo(() => ({
        basic: (v) => runStep(async () => {
            await updateMyProfile(basicToPayload(v));
            save("basic", v);
        }, 2),
        location: (v) => runStep(async () => {
            await updateMyProfile(locationToPayload(v));
            save("location", v);
        }, 3),
        routine: (v) => runStep(async () => {
            if (server.hasLifestyle)
                await updateLifestyle(v);
            save("routine", v);
        }, 4),
        habits: (v) => runStep(async () => {
            if (server.hasLifestyle)
                await updateLifestyle(v);
            save("habits", v);
        }, 5),
        interests: async (v) => {
            const current = useOnboardingStore.getState().answers;
            if (!server.hasLifestyle) {
                const payload = lifestyleCreatePayload({ ...current, interests: v });
                if (!payload) {
                    save("interests", v);
                    toast.error("A few earlier answers are missing", { description: "Please complete steps 3 and 4 first." });
                    goTo(firstIncompleteStep({ ...current, interests: v }));
                    return;
                }
                await runStep(async () => {
                    await saveLifestyle(payload);
                    save("interests", v);
                    setServer((s) => ({ ...s, hasLifestyle: true }));
                }, 6);
                return;
            }
            await runStep(async () => {
                await updateLifestyle(interestsToPayload(v));
                save("interests", v);
            }, 6);
        },
        boundaries: (v) => runStep(async () => {
            const saved = await savePreferences(draftsToPayload(v.preferences));
            save("boundaries", v);
            setServer((s) => ({ ...s, savedPreferenceKeys: saved.map((p) => p.preferenceKey) }));
        }, 7),
    }), [runStep, save, server.hasLifestyle, goTo]);
    const finish = useCallback(async () => {
        setSubmitting(true);
        try {
            const latest = await getCompletion();
            setCompletion(latest);
            if (latest.completionPercentage >= 100) {
                leavingRef.current = true;
                setDirty(false);
                router.replace(HOME_ROUTE);
                clearOnboardingDraft();
                toast.success("Your profile is complete", { description: "Nice work — you're ready for matching when it launches." });
            }
            else {
                toast.warning("Almost there", { description: "Complete the highlighted sections to finish your profile." });
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
        }
        catch (error) {
            toast.error(errorMessage(error));
        }
        finally {
            setSubmitting(false);
        }
    }, [router]);
    /* ---------- render ---------- */
    if (loadError) {
        return (<div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-bold text-ink">We couldn&apos;t load your profile</h1>
        <p className="mt-2 max-w-sm text-muted-foreground">{loadError}</p>
        <Button size="lg" className="mt-6" onClick={() => {
                setLoadError(null);
                setAttempt((n) => n + 1);
            }}>
          <RefreshCw data-icon="inline-start" aria-hidden="true"/>
          Try again
        </Button>
      </div>);
    }
    if (!ready || step === null || step > furthestStep)
        return <PageLoader label="Loading your progress…"/>;
    const meta = ONBOARDING_STEPS[step - 1];
    const lifestyleSynced = server.hasLifestyle;
    const saveHint = step === 3 || step === 4
        ? lifestyleSynced
            ? "Saved to your account when you continue."
            : "Saved on this device. Synced to your account after step 5."
        : step === TOTAL_STEPS
            ? undefined
            : "Saved to your account when you continue.";
    const stepProps = { onDirtyChange: setDirty };
    return (<OnboardingShell step={step} title={meta.title} description={meta.description} submitting={submitting} onBack={step > 1 ? () => goTo(step - 1) : undefined} saveHint={saveHint}>
      {step === 1 && <BasicInfoStep key="s1" {...stepProps} defaultValues={answers.basic ?? {}} onSubmit={handlers.basic}/>}
      {step === 2 && <LocationBudgetStep key="s2" {...stepProps} defaultValues={answers.location ?? {}} onSubmit={handlers.location}/>}
      {step === 3 && <RoutineStep key="s3" {...stepProps} defaultValues={answers.routine ?? {}} onSubmit={handlers.routine}/>}
      {step === 4 && <HabitsStep key="s4" {...stepProps} defaultValues={answers.habits ?? {}} onSubmit={handlers.habits}/>}
      {step === 5 && <InterestsStep key="s5" {...stepProps} defaultValues={answers.interests ?? {}} onSubmit={handlers.interests}/>}
      {step === 6 && (<BoundariesStep key="s6" {...stepProps} lockedKeys={server.savedPreferenceKeys} defaultValues={answers.boundaries ?? { preferences: buildPreferenceDrafts(answers, [], server.age) }} onSubmit={handlers.boundaries}/>)}
      {step === 7 && <ReviewStep answers={answers} completion={completion} onEdit={goTo} onFinish={finish}/>}
    </OnboardingShell>);
}
