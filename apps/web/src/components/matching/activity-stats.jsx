"use client";
import { usePathname } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { useResource } from "@/hooks/use-resource";
import { getDiscoveryStats } from "@/services/discovery.service";
import { useDiscoveryStore } from "@/store/discovery-store";
/** Counts from GET /v1/discovery/stats. Refreshes after navigation and after likes, passes and saves. */
export function ActivityStats() {
    const pathname = usePathname();
    const activity = useDiscoveryStore((s) => Object.keys(s.actedIds).length + Object.values(s.saved).filter(Boolean).length);
    const stats = useResource(`${pathname}|${activity}`, (signal) => getDiscoveryStats(signal));
    const rows = stats.data
        ? [
            { label: "Likes received", value: stats.data.totalLikesReceived },
            { label: "Matches", value: stats.data.totalMatches },
            { label: "Saved", value: stats.data.totalSavedProfiles },
            { label: "Profiles viewed", value: stats.data.totalProfilesViewed },
        ]
        : null;
    // Stats are a nice-to-have: on error the sidebar simply omits them.
    if (stats.status === "error")
        return null;
    return (<section aria-labelledby="activity-title" className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink/5">
      <h2 id="activity-title" className="px-1 text-sm font-bold text-ink">
        Your activity
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        {rows
            ? rows.map((r) => (<div key={r.label} className="rounded-2xl bg-sand/70 px-3 py-2.5">
                <dt className="text-[0.6875rem] leading-tight font-medium text-ink-soft">{r.label}</dt>
                <dd className="mt-0.5 font-heading text-lg font-bold text-ink">{r.value}</dd>
              </div>))
            : Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14 rounded-2xl"/>)}
      </dl>
    </section>);
}
