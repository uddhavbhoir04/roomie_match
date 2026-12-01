"use client";

import { z } from "zod";

import { Field, fieldA11y } from "@/components/forms/field";
import { Input } from "@/components/ui/input";
import { useStepForm, type StepProps } from "@/hooks/use-step-form";

const nameSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(100, "Name must be at most 100 characters")
    .regex(/^\p{L}[\p{L}\p{M} .'-]*$/u, "Use letters, spaces, dots, apostrophes or hyphens"),
});

export function NameForm(props: StepProps<z.infer<typeof nameSchema>> & { formId: string }) {
  const { form, submit } = useStepForm(nameSchema, props, ["fullName"]);
  const { register, formState: { errors } } = form;
  return (
    <form id={props.formId} onSubmit={submit} noValidate>
      <Field id="fullName" label="Full name" error={errors.fullName?.message}>
        <Input autoComplete="name" maxLength={100} {...fieldA11y("fullName", errors.fullName?.message)} {...register("fullName")} />
      </Field>
    </form>
  );
}
