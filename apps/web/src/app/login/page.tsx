import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = {
  title: "Login",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <ComingSoon
      title="Log in"
      intro="Accounts aren't open yet. Login with your phone number will be available when RoomieMatch launches in Mumbai."
    />
  );
}
