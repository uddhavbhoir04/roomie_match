import { Briefcase, Building2, CalendarDays, Home, MapPin, Wallet } from "lucide-react";

import { labelFor } from "@/constants/options";
import { budgetLine, hobbyLabels, lifestyleSections, moveInLine, nameWithAge, roomLine } from "@/lib/roommate-display";
import { cityLabel, localityLabels } from "@/lib/summaries";
import { cn } from "@/lib/utils";
import type { ProfileCard } from "@/schemas/matching";

import { ProfilePhoto } from "./profile-photo";

/** Hero block: photo, name, work and key facts. Shared by the profile and match pages. */
export function ProfileHero({ profile, children }: { profile: ProfileCard; children?: React.ReactNode }) {
  const localities = localityLabels(profile.city, profile.preferredLocalities);
  return (
    <section aria-labelledby="profile-name" className="overflow-hidden rounded-[1.75rem] bg-white shadow-soft ring-1 ring-ink/5">
      <ProfilePhoto name={profile.displayName} src={profile.profileImage} priority className="aspect-[16/9] w-full sm:aspect-[21/9]" />
      <div className="p-5 sm:p-6">
        <h1 id="profile-name" className="text-3xl font-extrabold text-ink">
          {nameWithAge(profile)}
        </h1>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-ink-soft">
          {profile.occupation ? (
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="size-4" aria-hidden="true" /> {profile.occupation}
            </span>
          ) : null}
          {profile.companyName ? (
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-4" aria-hidden="true" /> {profile.companyName}
            </span>
          ) : null}
          {profile.gender ? <span>{labelFor("gender", profile.gender)}</span> : null}
        </div>

        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          <Fact icon={MapPin} label="Neighbourhoods" value={`${localities.join(", ") || "—"} · ${cityLabel(profile.city)}`} />
          <Fact icon={Wallet} label="Monthly budget" value={budgetLine(profile)} />
          <Fact icon={CalendarDays} label="Move-in" value={moveInLine(profile)} />
          <Fact icon={Home} label="Looking for" value={roomLine(profile)} />
        </dl>
        {children}
      </div>
    </section>
  );
}

function Fact({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>; label: string; value: string }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-sand/60 px-3.5 py-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-coral-ink" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-ink-soft">{label}</dt>
        <dd className="font-semibold break-words text-ink">{value}</dd>
      </div>
    </div>
  );
}

/** Bio, lifestyle answers and hobbies. `sharedHobbies` (lower-case) are highlighted. */
export function ProfileAbout({ profile, sharedHobbies = [] }: { profile: ProfileCard; sharedHobbies?: string[] }) {
  const sections = lifestyleSections(profile);
  const hobbies = hobbyLabels(profile);
  const shared = new Set(sharedHobbies.map((h) => h.toLowerCase()));

  return (
    <div className="space-y-5">
      {profile.bio ? (
        <section aria-labelledby="about-title" className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6">
          <h2 id="about-title" className="text-lg font-bold text-ink">
            About {profile.displayName}
          </h2>
          <p className="mt-2 whitespace-pre-line text-ink">{profile.bio}</p>
        </section>
      ) : null}

      {sections.length ? (
        <section aria-labelledby="lifestyle-title" className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6">
          <h2 id="lifestyle-title" className="text-lg font-bold text-ink">
            Lifestyle
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-3">
            {sections.map((s) => (
              <div key={s.title}>
                <h3 className="text-xs font-bold tracking-wide text-ink-soft uppercase">{s.title}</h3>
                <dl className="mt-2 space-y-2">
                  {s.rows.map((r) => (
                    <div key={r.label} className="flex justify-between gap-3 text-sm md:block">
                      <dt className="text-ink-soft">{r.label}</dt>
                      <dd className="text-right font-semibold text-ink md:text-left">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {hobbies.length ? (
        <section aria-labelledby="hobbies-title" className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6">
          <h2 id="hobbies-title" className="text-lg font-bold text-ink">
            Hobbies & interests
          </h2>
          {shared.size ? (
            <p className="mt-1 text-sm text-ink-soft">
              Shared interests are highlighted.
            </p>
          ) : null}
          <ul className="mt-3 flex flex-wrap gap-2">
            {hobbies.map((h) => {
              const isShared = shared.has(h.toLowerCase());
              return (
                <li
                  key={h}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm font-medium",
                    isShared ? "bg-green-tint text-green-ink ring-1 ring-green/30" : "bg-sand text-ink",
                  )}
                >
                  {h}
                  {isShared ? <span className="sr-only"> (shared interest)</span> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
