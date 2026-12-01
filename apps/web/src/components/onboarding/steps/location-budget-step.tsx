"use client";

import { ChevronDown } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";

import { Field, fieldA11y } from "@/components/forms/field";
import { LocalityMultiSelect } from "@/components/forms/locality-multi-select";
import { OptionCards } from "@/components/forms/option-cards";
import { RupeeInput } from "@/components/forms/rupee-input";
import { Input } from "@/components/ui/input";
import { CITIES, LOCALITIES } from "@/constants/enums";
import { ROOM_REQUIREMENT_OPTIONS } from "@/constants/options";
import { STEP_FORM_ID, useStepForm, type StepProps } from "@/hooks/use-step-form";
import { isoInDays, isoToday } from "@/lib/validation";
import { locationBudgetSchema, type LocationBudgetValues } from "@/schemas/onboarding";

const FIELDS = ["city", "preferredLocalities", "budgetMin", "budgetMax", "moveInDate", "roomRequirement"] as const;

export function LocationBudgetStep(props: StepProps<LocationBudgetValues>) {
  const { form, submit } = useStepForm(
    locationBudgetSchema,
    { ...props, defaultValues: { city: "mumbai", preferredLocalities: [], ...props.defaultValues } },
    FIELDS,
  );
  const { register, control, setValue, formState: { errors } } = form;
  const city = useWatch({ control, name: "city" });

  return (
    <form id={props.formId ?? STEP_FORM_ID} onSubmit={submit} noValidate className="space-y-7">
      <Field id="city" label="City" error={errors.city?.message} hint="We're launching in Mumbai first. More cities are on the way.">
        <div className="relative">
          <select
            className="h-12 w-full appearance-none rounded-xl border border-input bg-white pr-10 pl-4 text-base text-ink outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            {...fieldA11y("city", errors.city?.message, "hint")}
            {...register("city", {
              onChange: () => setValue("preferredLocalities", [], { shouldDirty: true }),
            })}
          >
            {CITIES.map((c) => (
              <option key={c.value} value={c.value} disabled={!c.available}>
                {c.label}
                {c.available ? "" : " — coming soon"}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        </div>
      </Field>

      <Field id="preferredLocalities" label="Preferred neighbourhoods" error={errors.preferredLocalities?.message}>
        <Controller control={control} name="preferredLocalities" render={({ field }) => (
          <LocalityMultiSelect
            id="preferredLocalities"
            options={LOCALITIES[city] ?? []}
            value={field.value ?? []}
            onChange={field.onChange}
            invalid={!!errors.preferredLocalities}
            describedBy={errors.preferredLocalities ? "preferredLocalities-error" : undefined}
          />
        )} />
      </Field>

      <fieldset>
        <legend className="mb-3 text-[0.9375rem] font-semibold text-ink">Monthly rent budget (your share)</legend>
        <div className="grid gap-4 min-[420px]:grid-cols-2">
          <Field id="budgetMin" label={<span className="text-sm font-medium text-ink-soft">Minimum</span>} error={errors.budgetMin?.message}>
            <Controller control={control} name="budgetMin" render={({ field }) => (
              <RupeeInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} placeholder="15,000" {...fieldA11y("budgetMin", errors.budgetMin?.message)} />
            )} />
          </Field>
          <Field id="budgetMax" label={<span className="text-sm font-medium text-ink-soft">Maximum</span>} error={errors.budgetMax?.message}>
            <Controller control={control} name="budgetMax" render={({ field }) => (
              <RupeeInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} placeholder="20,000" {...fieldA11y("budgetMax", errors.budgetMax?.message)} />
            )} />
          </Field>
        </div>
      </fieldset>

      <Field id="moveInDate" label="Expected move-in date" error={errors.moveInDate?.message}>
        <Input type="date" min={isoToday()} max={isoInDays(365)} className="sm:max-w-64" {...fieldA11y("moveInDate", errors.moveInDate?.message)} {...register("moveInDate")} />
      </Field>

      <Field id="roomRequirement" as="group" label="What are you looking for?" error={errors.roomRequirement?.message}>
        <Controller control={control} name="roomRequirement" render={({ field }) => (
          <OptionCards columns={3} name={field.name} options={ROOM_REQUIREMENT_OPTIONS} value={field.value} onChange={field.onChange} invalid={!!errors.roomRequirement} />
        )} />
      </Field>
    </form>
  );
}
