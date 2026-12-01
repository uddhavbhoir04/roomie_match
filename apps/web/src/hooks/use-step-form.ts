"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, type DefaultValues, type FieldValues, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";

import { applyServerErrors } from "@/lib/form-errors";

export interface StepProps<T> {
  defaultValues: Partial<T>;
  onSubmit: (values: T) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
  /** DOM id of the <form>; lets a button outside the form submit it. */
  formId?: string;
}

/**
 * Shared wiring for onboarding/profile step forms:
 * zod validation, server field errors mapped onto inputs, and dirty-state reporting.
 */
export function useStepForm<T extends FieldValues>(
  schema: ZodType<T>,
  { defaultValues, onSubmit, onDirtyChange }: StepProps<T>,
  serverFields: readonly string[],
) {
  const form = useForm<T>({
    resolver: zodResolver(schema as never) as unknown as Resolver<T>,
    defaultValues: defaultValues as DefaultValues<T>,
    mode: "onTouched",
  });

  const { isDirty } = form.formState;
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      const message = applyServerErrors(error, form.setError, serverFields);
      if (message) toast.error(message);
    }
  });

  return { form, submit };
}

export const STEP_FORM_ID = "onboarding-step-form";
