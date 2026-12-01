"use client";

import { Camera } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";

import { UserAvatar } from "@/components/app/user-avatar";
import { Field, fieldA11y } from "@/components/forms/field";
import { OptionCards } from "@/components/forms/option-cards";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FOOD_OPTIONS, GENDER_OPTIONS } from "@/constants/options";
import { STEP_FORM_ID, useStepForm, type StepProps } from "@/hooks/use-step-form";
import { basicInfoSchema, type BasicInfoValues } from "@/schemas/onboarding";
import { useAuthStore } from "@/store/auth-store";

const FIELDS = ["age", "gender", "occupation", "companyName", "bio", "foodPreference"] as const;

export function BasicInfoStep(props: StepProps<BasicInfoValues>) {
  const { form, submit } = useStepForm(basicInfoSchema, { ...props, defaultValues: { companyName: "", bio: "", ...props.defaultValues } }, FIELDS);
  const { register, control, formState: { errors } } = form;
  const fullName = useAuthStore((s) => s.user?.fullName);
  const bio = useWatch({ control, name: "bio" }) ?? "";

  return (
    <form id={props.formId ?? STEP_FORM_ID} onSubmit={submit} noValidate className="space-y-7">
      <div className="flex items-center gap-4 rounded-2xl border border-dashed border-ink/15 bg-white p-4">
        <div className="relative">
          <UserAvatar name={fullName} className="size-16 text-xl" />
          <span className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full bg-sand text-ink-soft ring-2 ring-white">
            <Camera className="size-3.5" aria-hidden="true" />
          </span>
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-ink">Profile photo</p>
          <p className="text-sm text-muted-foreground">Photo uploads are coming soon. For now we&apos;ll show your initials.</p>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-[8rem_1fr]">
        <Field id="age" label="Age" error={errors.age?.message}>
          <Input type="number" inputMode="numeric" min={18} max={99} placeholder="26" {...fieldA11y("age", errors.age?.message)} {...register("age", { valueAsNumber: true })} />
        </Field>
        <Field id="occupation" label="Occupation" error={errors.occupation?.message}>
          <Input autoComplete="organization-title" placeholder="Product designer" maxLength={100} {...fieldA11y("occupation", errors.occupation?.message)} {...register("occupation")} />
        </Field>
      </div>

      <Field id="companyName" label="Company or college" optional error={errors.companyName?.message}>
        <Input autoComplete="organization" placeholder="Where you work or study" maxLength={120} {...fieldA11y("companyName", errors.companyName?.message)} {...register("companyName")} />
      </Field>

      <Field id="gender" as="group" label="Gender" error={errors.gender?.message} hint="Used for roommate-gender preferences. Not shown publicly in this phase.">
        <Controller control={control} name="gender" render={({ field }) => (
          <OptionCards compact name={field.name} options={GENDER_OPTIONS} value={field.value} onChange={field.onChange} invalid={!!errors.gender} />
        )} />
      </Field>

      <Field id="bio" label="Short bio" optional error={errors.bio?.message} hint={`${bio.length}/500 · What would a future flatmate love to know?`}>
        <Textarea rows={4} maxLength={500} placeholder="Early riser, weekend cook, big on clean kitchens…" {...fieldA11y("bio", errors.bio?.message, "hint")} {...register("bio")} />
      </Field>

      <Field id="foodPreference" as="group" label="Your food preference" error={errors.foodPreference?.message}>
        <Controller control={control} name="foodPreference" render={({ field }) => (
          <OptionCards compact name={field.name} options={FOOD_OPTIONS} value={field.value} onChange={field.onChange} invalid={!!errors.foodPreference} />
        )} />
      </Field>
    </form>
  );
}
