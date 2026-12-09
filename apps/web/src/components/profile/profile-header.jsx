import Link from "next/link";
import { Briefcase, CalendarDays, MailCheck, MapPin, Pencil, ShieldCheck, SlidersHorizontal, Utensils, Wallet } from "lucide-react";
import { UserAvatar } from "@/components/app/user-avatar";
import { VerifiedBadge } from "@/components/roommate/verified-badge";
import { Button } from "@/components/ui/button";
import { labelFor } from "@/constants/options";
import { ROUTES } from "@/lib/routes";
import { budgetText, cityLabel, formatDate, localityLabels } from "@/lib/summaries";
export function ProfileHeader({ profile, isIdentityVerified = false, isEmailVerified = false }) {
    const localities = localityLabels(profile.city, profile.preferredLocalities);
    const facts = [
        { icon: MapPin, label: "Location", value: profile.city ? `${cityLabel(profile.city)}${localities.length ? ` · ${localities.join(", ")}` : ""}` : null },
        { icon: Wallet, label: "Budget", value: profile.budgetMin != null ? budgetText(profile.budgetMin, profile.budgetMax) : null },
        { icon: CalendarDays, label: "Move-in", value: profile.moveInDate ? formatDate(profile.moveInDate) : null },
        { icon: Utensils, label: "Food", value: profile.foodPreference ? labelFor("foodPreference", profile.foodPreference) : null },
    ];
    return (<section aria-labelledby="profile-name" className="relative overflow-hidden rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-coral-tint/70 blur-2xl"/>
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
        <UserAvatar name={profile.fullName} src={profile.profileImage} className="size-20 text-2xl ring-4 ring-cream sm:size-24 sm:text-3xl"/>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 id="profile-name" className="text-2xl font-extrabold text-ink sm:text-3xl">
              {profile.fullName}
              {profile.age ? <span className="font-semibold text-ink-soft">, {profile.age}</span> : null}
            </h1>
            {isIdentityVerified ? <VerifiedBadge /> : null}
          </div>
          {profile.occupation ? (<p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
              <Briefcase className="size-4" aria-hidden="true"/>
              {profile.occupation}
              {profile.companyName ? ` · ${profile.companyName}` : ""}
            </p>) : null}
          {profile.bio ? <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-ink">{profile.bio}</p> : null}

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            {facts.map(({ icon: Icon, label, value }) => (<div key={label} className="flex items-start gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sand text-ink-soft">
                  <Icon className="size-4" aria-hidden="true"/>
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-medium break-words text-ink">{value ?? "Not set"}</dd>
                </div>
              </div>))}
          </dl>
        </div>
      </div>

      <div className="relative mt-6 flex flex-wrap gap-2.5">
        <Button asChild size="lg">
          <Link href={ROUTES.editProfile}>
            <Pencil data-icon="inline-start" aria-hidden="true"/>
            Edit profile
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="bg-white">
          <Link href={ROUTES.editLifestyle}>
            <SlidersHorizontal data-icon="inline-start" aria-hidden="true"/>
            Edit lifestyle & preferences
          </Link>
        </Button>
        {!isEmailVerified ? (
          <Button asChild size="lg" variant="outline" className="bg-white">
            <Link href={ROUTES.verifyEmail}>
              <MailCheck data-icon="inline-start" aria-hidden="true"/>
              Verify email
            </Link>
          </Button>
        ) : null}
        <Button asChild size="lg" variant="outline" className="bg-white">
          <Link href={ROUTES.verification}>
            <ShieldCheck data-icon="inline-start" aria-hidden="true"/>
            {isIdentityVerified ? "Verification status" : "Verify identity"}
          </Link>
        </Button>
      </div>
    </section>);
}
