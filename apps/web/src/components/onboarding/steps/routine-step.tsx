"use client";

import { Moon, Sun } from "lucide-react";
import { Controller } from "react-hook-form";

import { Field, fieldA11y } from "@/components/forms/field";
import { OptionCards } from "@/components/forms/option-cards";
import { TimeSelect } from "@/components/forms/time-select";
import { NOISE_OPTIONS, WORK_MODE_OPTIONS } from "@/constants/options";
import { STEP_FORM_ID, useStepForm, type StepProps } from "@/hooks/use-step-form";
import { routineSchema, type RoutineValues } from "@/schemas/onboarding";

const FIELDS = ["sleepTime", "wakeUpTime", "workMode", "noisePreference"] as const;

export function RoutineStep(props: StepProps<RoutineValues>) {
  const { form, submit } = useStepForm(routineSchema, props, FIELDS);
  const { control, formState: { errors } } = form;

  return (
    <form id={props.formId ?? STEP_FORM_ID} onSubmit={submit} noValidate className="space-y-8">
      <div className="grid gap-5 min-[420px]:grid-cols-2">
        <Field id="sleepTime" label={<span className="inline-flex items-center gap-2"><Moon className="size-4 text-lavender-ink" aria-hidden="true" />What time do you usually sleep?</span>} error={errors.sleepTime?.message}>
          <Controller control={control} name="sleepTime" render={({ field }) => (
            <TimeSelect value={field.value} onChange={field.onChange} onBlur={field.onBlur} {...fieldA11y("sleepTime", errors.sleepTime?.message)} />
          )} />
        </Field>
        <Field id="wakeUpTime" label={<span className="inline-flex items-center gap-2"><Sun className="size-4 text-coral-ink" aria-hidden="true" />What time do you wake up?</span>} error={errors.wakeUpTime?.message}>
          <Controller control={control} name="wakeUpTime" render={({ field }) => (
            <TimeSelect value={field.value} onChange={field.onChange} onBlur={field.onBlur} {...fieldA11y("wakeUpTime", errors.wakeUpTime?.message)} />
          )} />
        </Field>
      </div>

      <Field id="workMode" as="group" label="How do you work?" error={errors.workMode?.message}>
        <Controller control={control} name="workMode" render={({ field }) => (
          <OptionCards columns={2} name={field.name} options={WORK_MODE_OPTIONS} value={field.value} onChange={field.onChange} invalid={!!errors.workMode} />
        )} />
      </Field>

      <Field id="noisePreference" as="group" label="What kind of home do you prefer?" error={errors.noisePreference?.message}>
        <Controller control={control} name="noisePreference" render={({ field }) => (
          <OptionCards columns={1} name={field.name} options={NOISE_OPTIONS} value={field.value} onChange={field.onChange} invalid={!!errors.noisePreference} />
        )} />
      </Field>
    </form>
  );
}
