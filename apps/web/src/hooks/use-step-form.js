"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { applyServerErrors } from "@/lib/form-errors";
/**
 * Shared wiring for onboarding/profile step forms:
 * zod validation, server field errors mapped onto inputs, and dirty-state reporting.
 */
export function useStepForm(schema, { defaultValues, onSubmit, onDirtyChange }, serverFields) {
    const form = useForm({
        resolver: zodResolver(schema),
        defaultValues: defaultValues,
        mode: "onTouched",
    });
    const { isDirty } = form.formState;
    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);
    const submit = form.handleSubmit(async (values) => {
        try {
            await onSubmit(values);
        }
        catch (error) {
            const message = applyServerErrors(error, form.setError, serverFields);
            if (message)
                toast.error(message);
        }
    });
    return { form, submit };
}
export const STEP_FORM_ID = "onboarding-step-form";
