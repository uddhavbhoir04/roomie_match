"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { actionErrorMessage, isGoneError } from "@/lib/roommate-display";
import type { ActionResult, DiscoveryAction, ProfileCard } from "@/schemas/matching";
import { blockUser } from "@/services/blocks.service";
import { sendDiscoveryAction } from "@/services/discovery.service";
import { removeSavedProfile, saveProfile } from "@/services/saved-profiles.service";
import { useDiscoveryStore } from "@/store/discovery-store";

export type PendingKind = DiscoveryAction | "SAVE" | "BLOCK";

export type ActOutcome =
  | { ok: true; result: ActionResult }
  /** `gone`: the profile can no longer be acted on (404 / already matched) and should leave any list. */
  | { ok: false; gone: boolean; error: unknown };

export interface MatchEvent {
  profile: ProfileCard;
  matchId: string;
  conversationId?: string;
  compatibilityScore: number;
}

/**
 * Like / pass / save / block with duplicate-request protection.
 * A second tap while a request for the same profile is in flight is ignored, and a match is
 * only ever announced when the server's response says `isMatch: true`.
 */
export function useProfileActions({ onMatch }: { onMatch?: (event: MatchEvent) => void } = {}) {
  const inflight = useRef(new Set<string>());
  const [pending, setPending] = useState<Record<string, PendingKind>>({});

  const begin = useCallback((userId: string, kind: PendingKind) => {
    if (inflight.current.has(userId)) return false;
    inflight.current.add(userId);
    setPending((p) => ({ ...p, [userId]: kind }));
    return true;
  }, []);

  const end = useCallback((userId: string) => {
    inflight.current.delete(userId);
    setPending((p) => {
      const next = { ...p };
      delete next[userId];
      return next;
    });
  }, []);

  /** Sends LIKE/PASS. The caller removes the card (after its exit animation starts) using the outcome. */
  const act = useCallback(
    async (profile: ProfileCard, action: DiscoveryAction): Promise<ActOutcome | null> => {
      if (!begin(profile.userId, action)) return null;
      try {
        const result = await sendDiscoveryAction(profile.userId, action);
        const store = useDiscoveryStore.getState();
        store.removeCard(profile.userId, { passed: action === "PASS" ? profile : undefined });
        if (result.isMatch && result.match) {
          onMatch?.({
            profile,
            matchId: result.match.matchId,
            conversationId: result.match.conversationId,
            compatibilityScore: result.match.compatibilityScore,
          });
        }
        void store.refillIfLow();
        return { ok: true, result };
      } catch (error) {
        const gone = isGoneError(error);
        if (gone) useDiscoveryStore.getState().removeCard(profile.userId, { acted: false });
        toast.error(actionErrorMessage(error));
        return { ok: false, gone, error };
      } finally {
        end(profile.userId);
      }
    },
    [begin, end, onMatch],
  );

  const saved = useDiscoveryStore((s) => s.saved);

  /** Saves or un-saves. Resolves to the new saved state, or null if nothing changed. */
  const toggleSave = useCallback(
    async (profile: ProfileCard, currentlySaved: boolean): Promise<boolean | null> => {
      if (!begin(profile.userId, "SAVE")) return null;
      const store = useDiscoveryStore.getState();
      try {
        if (currentlySaved) {
          await removeSavedProfile(profile.userId).catch((error: unknown) => {
            // Already gone on the server — that's the state we wanted.
            if (!isGoneError(error)) throw error;
          });
          store.setSaved(profile.userId, false);
          toast.success(`Removed ${profile.displayName} from saved`);
          return false;
        }
        await saveProfile(profile.userId);
        store.setSaved(profile.userId, true);
        toast.success(`Saved ${profile.displayName}`, { description: "Find them any time under Saved." });
        return true;
      } catch (error) {
        if (isGoneError(error)) store.removeCard(profile.userId, { acted: false });
        toast.error(actionErrorMessage(error));
        return null;
      } finally {
        end(profile.userId);
      }
    },
    [begin, end],
  );

  /** Blocks a user. Resolves true on success. */
  const block = useCallback(
    async (profile: Pick<ProfileCard, "userId" | "displayName">): Promise<boolean> => {
      if (!begin(profile.userId, "BLOCK")) return false;
      try {
        await blockUser(profile.userId);
        const store = useDiscoveryStore.getState();
        store.removeCard(profile.userId);
        store.setSaved(profile.userId, false);
        toast.success(`${profile.displayName} is blocked`, { description: "You won't see each other on RoomieMatch." });
        return true;
      } catch (error) {
        toast.error(actionErrorMessage(error));
        return false;
      } finally {
        end(profile.userId);
      }
    },
    [begin, end],
  );

  return { act, toggleSave, block, pending, saved };
}
