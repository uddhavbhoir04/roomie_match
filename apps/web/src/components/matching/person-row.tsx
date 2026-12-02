import Link from "next/link";

import { CompatibilityRing } from "@/components/roommate/compatibility-ring";
import { locationText, nameWithAge, scoreBand } from "@/lib/roommate-display";
import { cn } from "@/lib/utils";
import type { ProfileCard } from "@/schemas/matching";

import { ProfilePhoto } from "./profile-photo";

/** Compact person card used by the matches and saved lists. The name links to `href`. */
export function PersonCard({
  profile,
  href,
  score,
  scoreLabel = "compatible",
  meta,
  badge,
  children,
  muted = false,
}: {
  profile: ProfileCard;
  href: string;
  score?: number;
  scoreLabel?: string;
  meta?: React.ReactNode;
  badge?: React.ReactNode;
  children?: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <li className={cn("relative flex flex-col rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink/5 transition-shadow hover:shadow-lift", muted && "opacity-80")}>
      <div className="flex items-start gap-3.5">
        <ProfilePhoto name={profile.displayName} src={profile.profileImage} alt="" className="size-16 shrink-0 rounded-2xl" initialsClassName="text-xl" />
        <div className="min-w-0 flex-1">
          {badge}
          <h2 className="truncate text-lg font-bold text-ink">
            <Link href={href} className="outline-none after:absolute after:inset-0 focus-visible:underline">
              {nameWithAge(profile)}
            </Link>
          </h2>
          {profile.occupation ? <p className="truncate text-sm text-ink-soft">{profile.occupation}</p> : null}
          <p className="truncate text-sm text-ink-soft">{locationText(profile)}</p>
        </div>
        {score !== undefined ? <CompatibilityRing value={score} size={52} textClassName="text-xs" label={`${scoreLabel} — ${scoreBand(score).label.toLowerCase()}`} /> : null}
      </div>
      {meta ? <div className="mt-3 text-xs text-ink-soft">{meta}</div> : null}
      {children ? <div className="relative z-10 mt-4 flex flex-wrap gap-2">{children}</div> : null}
    </li>
  );
}
