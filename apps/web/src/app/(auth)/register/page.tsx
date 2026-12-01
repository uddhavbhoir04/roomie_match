import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Join RoomieMatch and find flatmates who match your lifestyle.",
  robots: { index: false, follow: true },
};

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Create your account</h1>
      <p className="mt-2 mb-8 text-muted-foreground">It takes a minute. Your lifestyle profile comes next.</p>
      <RegisterForm />
    </>
  );
}
