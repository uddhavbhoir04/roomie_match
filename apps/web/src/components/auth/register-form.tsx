"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useState } from "react";
import { toast } from "sonner";

import { Field, fieldA11y } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { applyServerErrors } from "@/lib/form-errors";
import { ROUTES } from "@/lib/routes";
import { normalizeIndianMobile } from "@/lib/validation";
import { registerFormSchema, type RegisterFormValues } from "@/schemas/auth";
import { register as registerUser } from "@/services/auth.service";

import { FormAlert } from "./form-alert";
import { PasswordInput } from "./password-input";
import { PasswordStrength } from "./password-strength";

const SERVER_FIELDS = ["fullName", "email", "phone", "password"] as const;

export function RegisterForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { fullName: "", email: "", phone: "", password: "", confirmPassword: "", acceptTerms: false },
    mode: "onTouched",
  });
  const password = useWatch({ control, name: "password" });

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    try {
      await registerUser({
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone ? normalizeIndianMobile(values.phone) : null,
        password: values.password,
      });
      toast.success("Account created", { description: "Let's set up your profile." });
      setDone(true);
      // GuestRedirect sends the new user to onboarding once the session is set.
    } catch (error) {
      setFormError(applyServerErrors(error, setError, SERVER_FIELDS));
    }
  };

  const busy = isSubmitting || done;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5" aria-label="Create your account">
      <FormAlert message={formError} />

      <Field id="fullName" label="Full name" error={errors.fullName?.message}>
        <Input autoComplete="name" placeholder="Rahul Sharma" {...fieldA11y("fullName", errors.fullName?.message)} {...register("fullName")} />
      </Field>

      <Field id="email" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" {...fieldA11y("email", errors.email?.message)} {...register("email")} />
      </Field>

      <Field id="phone" label="Mobile number" optional error={errors.phone?.message} hint="Indian mobile. We'll use it for verification later — it's never shown publicly.">
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base font-medium text-ink-soft" aria-hidden="true">
            +91
          </span>
          <Input
            type="tel"
            autoComplete="tel-national"
            inputMode="tel"
            placeholder="98765 43210"
            className="pl-14"
            {...fieldA11y("phone", errors.phone?.message, "phone-hint-text")}
            {...register("phone")}
          />
        </div>
      </Field>

      <Field id="password" label="Password" error={errors.password?.message} hint="At least 8 characters, with a letter and a number.">
        <PasswordInput autoComplete="new-password" {...fieldA11y("password", errors.password?.message, "hint")} {...register("password")} />
        <PasswordStrength password={password} />
      </Field>

      <Field id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
        <PasswordInput autoComplete="new-password" {...fieldA11y("confirmPassword", errors.confirmPassword?.message)} {...register("confirmPassword")} />
      </Field>

      <div className="space-y-2">
        <Controller
          control={control}
          name="acceptTerms"
          render={({ field }) => (
            <label htmlFor="acceptTerms" className="flex cursor-pointer items-start gap-3 text-sm text-ink-soft">
              <Checkbox
                id="acceptTerms"
                checked={field.value}
                onCheckedChange={(v) => field.onChange(v === true)}
                onBlur={field.onBlur}
                aria-invalid={errors.acceptTerms ? true : undefined}
                aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined}
                className="mt-0.5"
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" className="font-medium text-coral-ink underline underline-offset-4" target="_blank">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="font-medium text-coral-ink underline underline-offset-4" target="_blank">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          )}
        />
        {errors.acceptTerms ? (
          <p id="acceptTerms-error" role="alert" className="text-sm font-medium text-destructive">
            {errors.acceptTerms.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="xl" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" data-icon="inline-start" aria-hidden="true" /> : null}
        {done ? "Setting things up…" : isSubmitting ? "Creating account…" : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={ROUTES.login} className="font-semibold text-coral-ink underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
