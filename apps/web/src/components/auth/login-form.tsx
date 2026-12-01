"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Field, fieldA11y } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { ROUTES } from "@/lib/routes";
import { loginFormSchema, type LoginFormValues } from "@/schemas/auth";
import { login } from "@/services/auth.service";

import { FormAlert } from "./form-alert";
import { PasswordInput } from "./password-input";

function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "INVALID_CREDENTIALS") return "That email and password don't match. Please try again.";
    if (error.code === "ACCOUNT_SUSPENDED") return "This account isn't active. Please contact support.";
    if (error.code === "RATE_LIMITED") return "Too many failed attempts. Please wait 15 minutes and try again.";
  }
  return errorMessage(error);
}

export function LoginForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    try {
      await login({ email: values.email.trim().toLowerCase(), password: values.password });
      setDone(true);
      // GuestRedirect routes to ?next, onboarding or home based on profile completion.
    } catch (error) {
      setFormError(loginErrorMessage(error));
    }
  };

  const busy = isSubmitting || done;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5" aria-label="Log in">
      <FormAlert message={formError} />

      <Field id="email" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" {...fieldA11y("email", errors.email?.message)} {...register("email")} />
      </Field>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="text-[0.9375rem] font-semibold text-ink">
            Password
          </label>
          <Link href={ROUTES.forgotPassword} className="text-sm font-medium text-coral-ink underline-offset-4 hover:underline">
            Forgot password?
          </Link>
        </div>
        <PasswordInput autoComplete="current-password" {...fieldA11y("password", errors.password?.message)} {...register("password")} />
        {errors.password ? (
          <p id="password-error" role="alert" className="text-sm font-medium text-destructive">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="xl" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" data-icon="inline-start" aria-hidden="true" /> : null}
        {done ? "Signing you in…" : isSubmitting ? "Logging in…" : "Log in"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        New to RoomieMatch?{" "}
        <Link href={ROUTES.register} className="font-semibold text-coral-ink underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
