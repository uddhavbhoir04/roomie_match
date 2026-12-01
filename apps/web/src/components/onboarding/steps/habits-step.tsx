"use client";

import { Controller } from "react-hook-form";

import { Field } from "@/components/forms/field";
import { OptionCards } from "@/components/forms/option-cards";
import { CLEANING_OPTIONS, DRINKING_OPTIONS, GUEST_OPTIONS, PARTY_OPTIONS, SMOKING_OPTIONS } from "@/constants/options";
import { STEP_FORM_ID, useStepForm, type StepProps } from "@/hooks/use-step-form";
import { habitsSchema, type HabitsValues } from "@/schemas/onboarding";

const QUESTIONS = [
  { name: "cleaningFrequency", label: "How often do you clean?", options: CLEANING_OPTIONS },
  { name: "smokingHabit", label: "Do you smoke?", options: SMOKING_OPTIONS },
  { name: "drinkingHabit", label: "Do you drink?", options: DRINKING_OPTIONS },
  { name: "guestFrequency", label: "How often do you invite guests over?", options: GUEST_OPTIONS },
  { name: "partyFrequency", label: "How often do you party at home?", options: PARTY_OPTIONS },
] as const;

const FIELDS = QUESTIONS.map((q) => q.name);

export function HabitsStep(props: StepProps<HabitsValues>) {
  const { form, submit } = useStepForm(habitsSchema, props, FIELDS);
  const { control, formState: { errors } } = form;

  return (
    <form id={props.formId ?? STEP_FORM_ID} onSubmit={submit} noValidate className="space-y-8">
      {QUESTIONS.map((q) => (
        <Field key={q.name} id={q.name} as="group" label={q.label} error={errors[q.name]?.message}>
          <Controller control={control} name={q.name} render={({ field }) => (
            <OptionCards columns={2} name={field.name} options={[...q.options]} value={field.value} onChange={field.onChange} invalid={!!errors[q.name]} />
          )} />
        </Field>
      ))}
    </form>
  );
}
