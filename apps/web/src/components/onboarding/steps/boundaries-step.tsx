"use client";

import { Info } from "lucide-react";
import { Controller, useFieldArray, useWatch } from "react-hook-form";

import { FieldError } from "@/components/forms/field";
import { preferenceMeta } from "@/constants/options";
import { STEP_FORM_ID, useStepForm, type StepProps } from "@/hooks/use-step-form";
import { boundariesSchema, MIN_PREFERENCES, type BoundariesValues } from "@/schemas/onboarding";

import { PreferenceCard } from "../preference-card";

interface BoundariesStepProps extends StepProps<BoundariesValues> {
  /** Keys already saved on the server (can't be removed via the API yet). */
  lockedKeys: string[];
}

export function BoundariesStep({ lockedKeys, ...props }: BoundariesStepProps) {
  const { form, submit } = useStepForm(boundariesSchema, props, ["preferences"]);
  const { control, formState: { errors } } = form;
  const { fields } = useFieldArray({ control, name: "preferences" });
  const prefs = useWatch({ control, name: "preferences" }) ?? [];
  const enabledCount = prefs.filter((p) => p?.enabled).length;
  const nonNegotiableCount = prefs.filter((p) => p?.enabled && p.isNonNegotiable).length;
  const listError = errors.preferences?.root?.message ?? errors.preferences?.message;

  return (
    <form id={props.formId ?? STEP_FORM_ID} onSubmit={submit} noValidate className="space-y-5">
      <div className="flex gap-3 rounded-2xl bg-lavender-tint p-4 text-sm text-lavender-ink">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <strong className="font-semibold">Non-negotiables</strong> act as hard filters: people who don&apos;t fit them won&apos;t be
          recommended. Use them for true dealbreakers (like smoking indoors) and use importance for everything else.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm" aria-live="polite">
        <span className={enabledCount >= MIN_PREFERENCES ? "font-medium text-green-ink" : "font-medium text-ink-soft"}>
          {enabledCount} selected · choose at least {MIN_PREFERENCES}
        </span>
        <span className="text-muted-foreground">{nonNegotiableCount} non-negotiable</span>
      </div>

      {listError ? <FieldError id="preferences-error">{listError}</FieldError> : null}

      <div className="space-y-3">
        {fields.map((f, index) => {
          const meta = preferenceMeta(f.key);
          if (!meta) return null;
          return (
            <Controller
              key={f.id}
              control={control}
              name={`preferences.${index}`}
              render={({ field }) => (
                <PreferenceCard
                  meta={meta}
                  draft={field.value}
                  onChange={field.onChange}
                  locked={lockedKeys.includes(meta.key)}
                  error={errors.preferences?.[index]?.value?.message}
                />
              )}
            />
          );
        })}
      </div>
    </form>
  );
}
