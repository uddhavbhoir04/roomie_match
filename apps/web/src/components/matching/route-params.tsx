"use client";

import { useParams } from "next/navigation";

import { MatchDetailScreen } from "./match-detail-screen";
import { ProfileView } from "./profile-view";

/**
 * Dynamic segments are read on the client (useParams inside Suspense, as Cache Components require).
 * Keyed by id so moving between two profiles starts from a clean state.
 */
export function ProfileRoute() {
  const { userId } = useParams<{ userId: string }>();
  return <ProfileView key={userId} userId={userId} />;
}

export function MatchRoute() {
  const { matchId } = useParams<{ matchId: string }>();
  return <MatchDetailScreen key={matchId} matchId={matchId} />;
}
