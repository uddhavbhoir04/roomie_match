import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <>
      <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Welcome back</h1>
      <p className="mt-2 mb-8 text-muted-foreground">Log in to continue with your RoomieMatch profile.</p>
      <LoginForm />
    </>
  );
}
