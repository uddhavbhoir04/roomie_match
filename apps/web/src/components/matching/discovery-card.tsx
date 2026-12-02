import { Briefcase, CalendarDays, Home, MapPin, Sparkles, Wallet } from "lucide-react";

import { CompatibilityRing } from "@/components/roommate/compatibility-ring";
import { budgetLine, hobbyLabels, lifestyleTags, locationText, moveInLine, nameWithAge, roomLine, scoreBand } from "@/lib/roommate-display";
import { cn } from "@/lib/utils";
import type { ProfileCard } from "@/schemas/matching";

import { ProfilePhoto } from "./profile-photo";

/** The roommate card shown in the discovery deck. Purely presentational. */
export function DiscoveryCard({ profile, priority = false, className }: { profile: ProfileCard; priority?: boolean; className?: string }) {
  const score = profile.compatibility?.compatibilityScore;
  const tags = lifestyleTags(profile);
  const hobbies = hobbyLabels(profile);
  const headingId = `card-${profile.userId}`;

  return (
    <article
      aria-labelledby={headingId}
      className={cn("flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-lift ring-1 ring-ink/5", className)}
    >
      <div className="relative">
        <ProfilePhoto name={profile.displayName} src={profile.profileImage} priority={priority} className="aspect-[16/9] w-full sm:aspect-[16/8]" />
        {score !== undefined ? (
          <div className="absolute top-3 right-3 flex items-center gap-2 rounded-full bg-white/95 py-1 pr-3.5 pl-1 shadow-soft backdrop-blur">
            <CompatibilityRing value={score} size={44} textClassName="text-[0.6875rem] tracking-tight" label={`compatible — ${scoreBand(score).label.toLowerCase()}`} />
            <span className="text-xs font-bold text-ink" aria-hidden="true">
              match
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h2 id={headingId} className="text-2xl font-extrabold text-ink">
            {nameWithAge(profile)}
          </h2>
          {profile.occupation ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-ink-soft">
              <Briefcase className="size-3.5" aria-hidden="true" />
              {profile.occupation}
            </p>
          ) : null}
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm">
          <Fact icon={MapPin} label="Location" value={locationText(profile)} />
          <Fact icon={Wallet} label="Budget" value={budgetLine(profile).replace(" / month", "")} />
          <Fact icon={CalendarDays} label="Move-in" value={moveInLine(profile)} />
          <Fact icon={Home} label="Looking for" value={roomLine(profile)} />
        </dl>

        {profile.compatibility?.explanation ? (
          <p className="flex gap-2 rounded-2xl bg-green-tint/70 px-3 py-2 text-sm text-green-ink">
            <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {profile.compatibility.explanation}
          </p>
        ) : null}

        {tags.length ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Lifestyle">
            {tags.map((t) => (
              <li key={t} className="rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-ink">
                {t}
              </li>
            ))}
          </ul>
        ) : null}

        {hobbies.length ? (
          <p className="text-sm text-ink-soft">
            <span className="font-semibold text-ink">Hobbies:</span> {hobbies.join(", ")}
          </p>
        ) : null}
      </div>
    </article>
  );
}

function Fact({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-xs text-ink-soft">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-0.5 truncate font-semibold text-ink" title={value}>
        {value}
      </dd>
    </div>
  );
}
