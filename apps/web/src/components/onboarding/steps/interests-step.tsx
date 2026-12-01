"use client";

import { Controller } from "react-hook-form";

import { ChipSelect } from "@/components/forms/chip-select";
import { Field } from "@/components/forms/field";
import { OptionCards } from "@/components/forms/option-cards";
import { HOBBY_SUGGESTIONS, PET_OPTIONS, PRIVACY_OPTIONS, TEMPERATURE_OPTIONS } from "@/constants/options";
import { STEP_FORM_ID, useStepForm, type StepProps } from "@/hooks/use-step-form";
import { interestsSchema, type InterestsValues } from "@/schemas/onboarding";

const FIELDS = ["petPreference", "privacyPreference", "hobbies", "temperaturePreference"] as const;
const HOBBY_OPTIONS = HOBBY_SUGGESTIONS.map((h) => ({ value: h, label: h.charAt(0).toUpperCase() + h.slice(1) }));

export function InterestsStep(props: StepProps<InterestsValues>) {
  const { form, submit } = useStepForm(
    interestsSchema,
    { ...props, defaultValues: { hobbies: [], temperaturePreference: null, ...props.defaultValues } },
    FIELDS,
  );
  const { control, formState: { errors } } = form;

  return (
    <form id={props.formId ?? STEP_FORM_ID} onSubmit={submit} noValidate className="space-y-8">
      <Field id="petPreference" as="group" label="How do you feel about pets?" error={errors.petPreference?.message}>
        <Controller control={control} name="petPreference" render={({ field }) => (
          <OptionCards columns={2} name={field.name} options={PET_OPTIONS} value={field.value} onChange={field.onChange} invalid={!!errors.petPreference} />
        )} />
      </Field>

      <Field id="hobbies" as="group" label="What do you enjoy?" optional error={errors.hobbies?.message ?? errors.hobbies?.root?.message}>
        <Controller control={control} name="hobbies" render={({ field }) => (
          <ChipSelect
            ariaLabel="Hobbies"
            options={HOBBY_OPTIONS}
            value={field.value ?? []}
            onChange={field.onChange}
            max={15}
            allowCustom={{ label: "Add your own hobby", maxLength: 30 }}
          />
        )} />
      </Field>

      <Field id="privacyPreference" as="group" label="How much privacy do you like at home?" error={errors.privacyPreference?.message}>
        <Controller control={control} name="privacyPreference" render={({ field }) => (
          <OptionCards columns={1} name={field.name} options={PRIVACY_OPTIONS} value={field.value} onChange={field.onChange} invalid={!!errors.privacyPreference} />
        )} />
      </Field>

      <Field id="temperaturePreference" as="group" label="Room temperature" optional>
        <Controller control={control} name="temperaturePreference" render={({ field }) => (
          <OptionCards compact name={field.name} options={TEMPERATURE_OPTIONS} value={field.value} onChange={field.onChange} />
        )} />
      </Field>
    </form>
  );
}
