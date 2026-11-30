import Image from "next/image";
import { BedDouble, MapPin, SprayCan, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cleaningLabel, sleepPatternLabel } from "@/data/demo-profiles";
import { formatBudgetRange } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DemoRoommateProfile } from "@/types/roommate";

import { CompatibilityRing } from "./compatibility-ring";
import { LifestyleTag } from "./lifestyle-tag";

interface RoommateCardProps {
  profile: DemoRoommateProfile;
  className?: string;
}

export function RoommateCard({ profile, className }: RoommateCardProps) {
  const headingId = `${profile.id}-name`;

  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        "group relative flex h-full flex-col rounded-3xl bg-card p-5 shadow-soft ring-1 ring-ink/5 transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift",
        className,
      )}
    >
      <div className="flex items-start gap-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-sand">
          <Image
            src={profile.avatarSrc}
            alt={`Illustrated avatar for demo profile ${profile.name}`}
            width={64}
            height={64}
            className="size-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <Badge variant="lavender" className="mb-1.5">
            Demo profile
          </Badge>
          <h3 id={headingId} className="truncate text-lg font-bold text-ink">
            {profile.name}, {profile.age}
          </h3>
          <p className="truncate text-sm text-muted-foreground">
            {profile.occupation}
          </p>
        </div>
        <CompatibilityRing value={profile.sampleCompatibility} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
        <Detail icon={MapPin} label="Preferred area" value={profile.preferredArea} />
        <Detail
          icon={Wallet}
          label="Budget / month"
          value={formatBudgetRange(profile.budget.min, profile.budget.max)}
        />
        <Detail
          icon={BedDouble}
          label="Sleep"
          value={`${sleepPatternLabel[profile.sleep.pattern]} · ${profile.sleep.bedtime}`}
        />
        <Detail icon={SprayCan} label="Cleaning" value={cleaningLabel[profile.cleaning]} />
      </dl>

      <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Lifestyle tags">
        {profile.tags.map((tag) => (
          <LifestyleTag key={tag}>{tag}</LifestyleTag>
        ))}
      </ul>
    </article>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-0.5 font-medium text-ink">{value}</dd>
    </div>
  );
}
