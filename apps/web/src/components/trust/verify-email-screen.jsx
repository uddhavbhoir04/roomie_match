"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, MailCheck, RefreshCw, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { ROUTES } from "@/lib/routes";
import { getEmailVerificationStatus, sendVerificationEmail, verifyEmailToken } from "@/services/auth.service";
import { useAuthStore } from "@/store/auth-store";

export function VerifyEmailScreen() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const authStatus = useAuthStore((s) => s.status);
  const authUser = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [verifyState, setVerifyState] = useState(token ? "verifying" : "idle");
  const [verifyError, setVerifyError] = useState(null);
  const [statusData, setStatusData] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [resending, setResending] = useState(false);

  // Verify token from query param when present.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    verifyEmailToken(token)
      .then(() => {
        if (cancelled) return;
        setVerifyState("success");
        if (authUser) setUser({ ...authUser, isEmailVerified: true });
      })
      .catch((err) => {
        if (cancelled) return;
        setVerifyState("error");
        setVerifyError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load current user's email verification status when signed in and no token is being verified.
  useEffect(() => {
    if (token || authStatus !== "authenticated") return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setStatusLoading(true);
    });
    getEmailVerificationStatus()
      .then((data) => {
        if (!cancelled) setStatusData(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setStatusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, authStatus]);

  async function handleResend() {
    setResending(true);
    try {
      const res = await sendVerificationEmail();
      if (res.alreadyVerified) {
        setStatusData((prev) => (prev ? { ...prev, isEmailVerified: true } : { isEmailVerified: true, email: authUser?.email ?? "" }));
        toast.success("Your email is already verified.");
      } else {
        toast.success("Verification email sent. Please check your inbox.");
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setResending(false);
    }
  }

  if (token) {
    if (verifyState === "verifying") {
      return (
        <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center shadow-soft ring-1 ring-ink/5">
          <Loader2 className="mx-auto size-10 animate-spin text-coral" aria-hidden="true" />
          <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">Verifying your email…</h1>
          <p className="mt-2 text-sm text-ink-soft">Please wait while we confirm your verification link.</p>
        </div>
      );
    }
    if (verifyState === "success") {
      return (
        <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center shadow-soft ring-1 ring-ink/5">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-green-tint text-green-ink">
            <CheckCircle2 className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">Email verified</h1>
          <p className="mt-2 text-sm text-ink-soft">Your email address has been confirmed on RoomieMatch.</p>
          <div className="mt-6 flex flex-col gap-2">
            <Button asChild size="lg">
              <Link href={authStatus === "authenticated" ? ROUTES.profile : ROUTES.login}>
                {authStatus === "authenticated" ? "Go to my profile" : "Log in to RoomieMatch"}
              </Link>
            </Button>
          </div>
        </div>
      );
    }
    const isExpired = verifyError instanceof ApiError && /expired/i.test(verifyError.message);
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center shadow-soft ring-1 ring-ink/5">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
          <XCircle className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">
          {isExpired ? "Verification link expired" : "Invalid verification link"}
        </h1>
        <p className="mt-2 text-sm text-ink-soft" role="alert">
          {errorMessage(verifyError)}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          {authStatus === "authenticated" ? (
            <Button size="lg" disabled={resending} onClick={handleResend}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" />
              {resending ? "Sending…" : "Resend verification email"}
            </Button>
          ) : (
            <Button asChild size="lg">
              <Link href={ROUTES.login}>Log in to request a new link</Link>
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (authStatus !== "authenticated") {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center shadow-soft ring-1 ring-ink/5">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-sand text-ink">
          <MailCheck className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">Email verification</h1>
        <p className="mt-2 text-sm text-ink-soft">Log in to view your email verification status or request a new verification link.</p>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href={`${ROUTES.login}?next=${encodeURIComponent(ROUTES.verifyEmail)}`}>Log in</Link>
        </Button>
      </div>
    );
  }

  const verified = statusData?.isEmailVerified ?? Boolean(authUser?.isEmailVerified);

  return (
    <div className="mx-auto max-w-md rounded-3xl bg-white p-8 shadow-soft ring-1 ring-ink/5">
      <div className="flex items-center justify-between gap-3">
        <span className="grid size-12 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <Badge variant={verified ? "success" : "sand"}>{verified ? "Verified" : "Pending"}</Badge>
      </div>
      <h1 className="mt-5 font-heading text-2xl font-extrabold text-ink">Email verification</h1>
      <p className="mt-2 text-sm text-ink-soft">
        {statusLoading
          ? "Checking your email verification status…"
          : verified
            ? `Your email (${statusData?.email ?? authUser?.email}) is verified.`
            : `Your email (${statusData?.email ?? authUser?.email}) is not verified yet. Request a verification link to confirm your account.`}
      </p>
      <div className="mt-6 flex flex-col gap-2.5">
        {!verified ? (
          <Button size="lg" disabled={resending || statusLoading} onClick={handleResend}>
            <RefreshCw data-icon="inline-start" aria-hidden="true" />
            {resending ? "Sending…" : "Send verification email"}
          </Button>
        ) : null}
        <Button asChild variant="outline" size="lg">
          <Link href={ROUTES.profile}>Back to profile</Link>
        </Button>
      </div>
    </div>
  );
}
