import type { Metadata } from "next";

import { ChatInboxScreen } from "@/components/chat/chat-inbox-screen";

export const metadata: Metadata = { title: "Messages" };

export default function ChatInboxPage() {
  return <ChatInboxScreen />;
}
