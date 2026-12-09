"use client";

import Link from "next/link";
import { Bookmark, Building2, CalendarDays, MapPin, Sofa } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/summaries";
import { propertyRoute } from "@/lib/routes";
import { resolveListingImageUrl } from "@/services/listings.service";

const LABEL_MAP = {
  ROOM: "Room",
  SHARED_ROOM: "Shared Room",
  PRIVATE_ROOM: "Private Room",
  ENTIRE_FLAT: "Entire Flat",
  FLAT_SHARE: "Flat Share",
  APARTMENT: "Apartment",
  INDEPENDENT_HOUSE: "Independent House",
  PG: "PG",
  HOSTEL: "Hostel",
  OTHER: "Other",
  FURNISHED: "Furnished",
  SEMI_FURNISHED: "Semi-furnished",
  UNFURNISHED: "Unfurnished",
};

export function formatEnumLabel(val) {
  return LABEL_MAP[val] ?? val;
}

export function formatINR(amount) {
  return `₹${Number(amount ?? 0).toLocaleString("en-IN")}`;
}

export function ListingCard({ listing, isSaved = false, onToggleSave, saving = false }) {
  const firstImage = listing.images?.[0] ? resolveListingImageUrl(listing.images[0].imageUrl) : null;

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-ink/5 transition-shadow hover:shadow-card">
      <div className="relative aspect-[16/10] w-full bg-sand">
        <Link href={propertyRoute(listing.listingId)} className="block h-full w-full">
          {firstImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={firstImage} alt={listing.title} className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-ink-soft">
              <Building2 className="size-10 opacity-40" aria-hidden="true" />
            </div>
          )}
        </Link>
        {onToggleSave ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            aria-label={isSaved ? `Remove ${listing.title} from saved` : `Save ${listing.title}`}
            onClick={() => onToggleSave(listing)}
            className={`absolute top-3 right-3 h-9 rounded-full bg-white/95 px-3 shadow-soft backdrop-blur ${
              isSaved ? "text-coral-ink border-coral/40" : "text-ink"
            }`}
          >
            <Bookmark className={`size-4 ${isSaved ? "fill-current" : ""}`} aria-hidden="true" />
          </Button>
        ) : null}
        <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
          <Badge variant="sand" className="bg-white/95 text-ink backdrop-blur">
            {formatEnumLabel(listing.listingType)}
          </Badge>
          <Badge variant="sand" className="bg-white/95 text-ink backdrop-blur">
            {formatEnumLabel(listing.propertyType)}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-heading text-xl font-extrabold text-ink">
              {formatINR(listing.monthlyRent)}
              <span className="text-xs font-medium text-ink-soft"> / mo</span>
            </p>
            <span className="text-xs text-ink-soft">Deposit {formatINR(listing.securityDeposit)}</span>
          </div>
          <Link href={propertyRoute(listing.listingId)} className="mt-1 block">
            <h2 className="line-clamp-1 font-heading text-lg font-bold text-ink hover:text-coral-ink">{listing.title}</h2>
          </Link>
          <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft capitalize">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {listing.locality}, {listing.city}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <Sofa className="size-3.5" aria-hidden="true" />
            {formatEnumLabel(listing.furnishingStatus)}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            From {formatDate(listing.availableFrom)}
          </span>
        </div>

        {listing.amenities?.length ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Amenities">
            {listing.amenities.slice(0, 3).map((a) => (
              <li key={a.id} className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-medium text-ink-soft ring-1 ring-ink/5">
                {a.name.replace(/_/g, " ").toLowerCase()}
              </li>
            ))}
            {listing.amenities.length > 3 ? (
              <li className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-medium text-ink-soft">
                +{listing.amenities.length - 3} more
              </li>
            ) : null}
          </ul>
        ) : null}

        <div className="mt-auto pt-2">
          <Button asChild variant="outline" className="w-full">
            <Link href={propertyRoute(listing.listingId)}>View room details</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
