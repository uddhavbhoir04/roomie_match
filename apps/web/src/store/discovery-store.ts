import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { errorMessage } from "@/lib/api/errors";
import { DEFAULT_FILTERS, filtersKey, type DiscoveryFilters } from "@/lib/discovery-filters";
import { isIncompleteError } from "@/lib/roommate-display";
import type { ProfileCard } from "@/schemas/matching";
import { getDiscovery } from "@/services/discovery.service";
import { getSavedProfiles } from "@/services/saved-profiles.service";

/** Profiles requested per discovery call. */
export const DECK_PAGE_SIZE = 20;
/** Refill the deck from the server when this many cards (or fewer) are left. */
export const REFILL_THRESHOLD = 3;

export type DeckStatus = "idle" | "loading" | "ready" | "error" | "incomplete";

interface DeckState {
  /** filtersKey() of the filters this deck was loaded with. */
  key: string | null;
  status: DeckStatus;
  error: string | null;
  /** Queue of cards; [0] is the one on top. */
  profiles: ProfileCard[];
  /** `pagination.total` from the last fetch (profiles matching the filters at that time). */
  total: number;
  /** `pagination.total` of the first fetch — tells "nobody matches" apart from "you've seen everyone". */
  initialTotal: number;
  /** Actions taken since the last fetch — the server already excludes them from `total` on the next call. */
  actedSinceFetch: number;
  refilling: boolean;
}

interface DiscoveryState {
  /** Public id of the signed-in user these filters belong to. */
  ownerId: string | null;
  filters: DiscoveryFilters;
  deck: DeckState;
  /** Ids acted on in this session — never shown again even if a refill races an action. */
  actedIds: Record<string, true>;
  /** The most recent PASS, which can be re-decided (the API allows PASS → LIKE). */
  lastPassed: ProfileCard | null;
  /** userId → saved, as last confirmed by the server. */
  saved: Record<string, boolean>;
  /**
   * Whether this user liked/passed anyone in this tab (survives reloads via sessionStorage).
   * An empty deck then means "you've seen everyone", not "nobody fits you".
   */
  everActed: boolean;

  bindOwner: (userId: string) => void;
  setFilters: (filters: DiscoveryFilters) => void;
  resetFilters: () => void;
  /**
   * Loads the deck unless one for the same filters (and `contextKey`, e.g. the viewer's profile
   * version) is already loaded — returning from a profile page doesn't refetch.
   */
  loadDeck: (opts?: { force?: boolean; contextKey?: string }) => Promise<void>;
  refillIfLow: () => Promise<void>;
  /** Removes a card after the server confirmed an action on it (or it became unavailable). */
  removeCard: (userId: string, opts?: { acted?: boolean; passed?: ProfileCard }) => void;
  /** Puts the last passed card back on top of the deck. */
  rewindPass: () => ProfileCard | null;
  setSaved: (userId: string, saved: boolean) => void;
  clear: () => void;
}

const emptyDeck = (): DeckState => ({
  key: null,
  status: "idle",
  error: null,
  profiles: [],
  total: 0,
  initialTotal: 0,
  actedSinceFetch: 0,
  refilling: false,
});

/** Guards against out-of-order responses when filters change quickly. */
let requestSeq = 0;
let savedSeeded = false;

export const useDiscoveryStore = create<DiscoveryState>()(
  persist(
    (set, get) => ({
      ownerId: null,
      filters: DEFAULT_FILTERS,
      deck: emptyDeck(),
      actedIds: {},
      lastPassed: null,
      saved: {},
      everActed: false,

      bindOwner: (userId) => {
        if (get().ownerId === userId) return;
        requestSeq++;
        savedSeeded = false;
        set({ ownerId: userId, filters: DEFAULT_FILTERS, deck: emptyDeck(), actedIds: {}, lastPassed: null, saved: {}, everActed: false });
      },

      setFilters: (filters) => set({ filters }),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),

      loadDeck: async ({ force = false, contextKey = "" } = {}) => {
        const { filters, deck } = get();
        const key = `${filtersKey(filters)}|${contextKey}`;
        // Cached: same filters and already loaded (e.g. returning from a profile page).
        if (!force && deck.key === key && (deck.status === "ready" || deck.status === "loading")) return;

        const seq = ++requestSeq;
        set({ deck: { ...emptyDeck(), key, status: "loading" }, lastPassed: null });
        if (!savedSeeded) void seedSaved();

        try {
          const res = await getDiscovery(filters, 1, DECK_PAGE_SIZE);
          if (seq !== requestSeq) return;
          const acted = get().actedIds;
          set({
            deck: {
              key,
              status: "ready",
              error: null,
              profiles: res.profiles.filter((p) => !acted[p.userId]),
              total: res.pagination.total,
              initialTotal: res.pagination.total,
              actedSinceFetch: 0,
              refilling: false,
            },
          });
        } catch (error) {
          if (seq !== requestSeq) return;
          set({
            deck: {
              ...emptyDeck(),
              key,
              status: isIncompleteError(error) ? "incomplete" : "error",
              error: errorMessage(error, "We couldn't load profiles. Please try again."),
            },
          });
        }
      },

      refillIfLow: async () => {
        const { deck, filters } = get();
        if (deck.status !== "ready" || deck.refilling) return;
        if (deck.profiles.length > REFILL_THRESHOLD) return;
        const serverRemaining = deck.total - deck.actedSinceFetch;
        if (serverRemaining <= deck.profiles.length) return; // nothing new on the server

        const seq = requestSeq;
        set({ deck: { ...deck, refilling: true } });
        try {
          // Acted-on profiles are excluded server-side, so page 1 again yields the next ones.
          const res = await getDiscovery(filters, 1, DECK_PAGE_SIZE);
          if (seq !== requestSeq) return;
          const current = get().deck;
          const acted = get().actedIds;
          const inDeck = new Set(current.profiles.map((p) => p.userId));
          const fresh = res.profiles.filter((p) => !inDeck.has(p.userId) && !acted[p.userId]);
          set({
            deck: {
              ...current,
              profiles: [...current.profiles, ...fresh],
              total: res.pagination.total,
              actedSinceFetch: 0,
              refilling: false,
            },
          });
        } catch {
          // A failed background refill isn't fatal; the next action retries it.
          if (seq === requestSeq) set({ deck: { ...get().deck, refilling: false } });
        }
      },

      removeCard: (userId, { acted = true, passed } = {}) => {
        const { deck, actedIds } = get();
        set({
          deck: {
            ...deck,
            profiles: deck.profiles.filter((p) => p.userId !== userId),
            actedSinceFetch: deck.actedSinceFetch + (acted && deck.profiles.some((p) => p.userId === userId) ? 1 : 0),
          },
          actedIds: acted ? { ...actedIds, [userId]: true } : actedIds,
          everActed: get().everActed || acted,
          lastPassed: passed ?? (get().lastPassed?.userId === userId ? null : get().lastPassed),
        });
      },

      rewindPass: () => {
        const { lastPassed, deck, actedIds } = get();
        if (!lastPassed) return null;
        const rest = { ...actedIds };
        delete rest[lastPassed.userId];
        set({
          deck: {
            ...deck,
            profiles: [lastPassed, ...deck.profiles.filter((p) => p.userId !== lastPassed.userId)],
            actedSinceFetch: Math.max(0, deck.actedSinceFetch - 1),
          },
          actedIds: rest,
          lastPassed: null,
        });
        return lastPassed;
      },

      setSaved: (userId, saved) => set({ saved: { ...get().saved, [userId]: saved } }),

      clear: () => {
        requestSeq++;
        savedSeeded = false;
        set({ ownerId: null, filters: DEFAULT_FILTERS, deck: emptyDeck(), actedIds: {}, lastPassed: null, saved: {}, everActed: false });
      },
    }),
    {
      name: "roomiematch-discovery",
      // Filters (+ the everActed flag) for this browser tab only. The deck is always fetched fresh.
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ ownerId: s.ownerId, filters: s.filters, everActed: s.everActed }),
      merge: (persisted, current) => {
        const p = persisted as Partial<Pick<DiscoveryState, "ownerId" | "filters" | "everActed">> | undefined;
        return { ...current, ownerId: p?.ownerId ?? null, filters: { ...DEFAULT_FILTERS, ...p?.filters }, everActed: p?.everActed === true };
      },
    },
  ),
);

/** Marks which profiles are already saved so the Save button starts in the right state. */
async function seedSaved() {
  savedSeeded = true;
  try {
    const { profiles } = await getSavedProfiles(1, 50);
    const saved = { ...useDiscoveryStore.getState().saved };
    for (const item of profiles) saved[item.user.userId] ??= true;
    useDiscoveryStore.setState({ saved });
  } catch {
    savedSeeded = false; // try again on the next deck load
  }
}

/** Called on logout so the next user on this device starts clean. */
export function clearDiscoveryState() {
  useDiscoveryStore.getState().clear();
  try {
    sessionStorage.removeItem("roomiematch-discovery");
  } catch {
    // storage unavailable (private mode) — nothing persisted anyway
  }
}
