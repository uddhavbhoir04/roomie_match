import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/app/page-loader";
import { ChatThreadRoute } from "@/components/chat/chat-thread-screen";

export const metadata: Metadata = { title: "Conversation" };

export default function ChatThreadPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading conversation…" />}>
      <ChatThreadRoute />
    </Suspense>
  );
}
