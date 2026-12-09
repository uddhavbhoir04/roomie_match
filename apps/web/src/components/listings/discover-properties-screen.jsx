"use client";

import Link from "next/link";
import { Home, PlusCircle, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { EmptyState, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { ROUTES } from "@/lib/routes";
import {
  FURNISHING_STATUSES,
  LISTING_TYPES,
  OCCUPANCY_TYPES,
  PROPERTY_TYPES,
} from "@/schemas/listings";
import { getAmenities, getListings } from "@/services/listings.service";
import { getSavedListings, saveListing, unsaveListing } from "@/services/saved-listings.service";

import { formatEnumLabel, ListingCard } from "./listing-card";

const INITIAL_FILTERS = {
  city: "",
  locality: "",
  minRent: "",
  maxRent: "",
  listingType: "",
  propertyType: "",
  furnishingStatus: "",
  occupancyType: "",
  availableFrom: "",
  amenities: [],
  sortBy: "newest",
};

export function DiscoverPropertiesScreen() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [applied, setApplied] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [savedIds, setSavedIds] = useState(new Set());
  const [savingId, setSavingId] = useState(null);

  const amenitiesRes = useResource("listing-amenities", (signal) => getAmenities(signal));
  const key = JSON.stringify({ ...applied, page });
  const resource = useResource(key, (signal) =>
    getListings({ ...applied, page, limit: 12 }, signal),
  );

  useEffect(() => {
    let cancelled = false;
    getSavedListings(1, 50)
      .then((data) => {
        if (cancelled) return;
        setSavedIds(new Set(data.savedListings.map((s) => s.listing.listingId)));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  function applyFilters(e) {
    e?.preventDefault();
    setPage(1);
    setApplied(filters);
  }

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
    setApplied(INITIAL_FILTERS);
    setPage(1);
  }

  function toggleAmenity(id) {
    setFilters((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(id)
        ? prev.amenities.filter((x) => x !== id)
        : [...prev.amenities, id],
    }));
  }

  async function handleToggleSave(listing) {
    const id = listing.listingId;
    setSavingId(id);
    const wasSaved = savedIds.has(id);
    try {
      if (wasSaved) {
        await unsaveListing(id);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        toast.success("Removed from saved properties");
      } else {
        await saveListing(id);
        setSavedIds((prev) => new Set(prev).add(id));
        toast.success("Property saved");
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="container-page py-6 sm:py-8">
      <PageHeading
        title="Find Rooms & Shared Flats"
        description="Browse approved rooms and shared flats across Mumbai with transparent rent and deposits."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setShowFilters((s) => !s)}>
              <SlidersHorizontal data-icon="inline-start" aria-hidden="true" />
              {showFilters ? "Hide filters" : "Filters"}
            </Button>
            <Button asChild>
              <Link href={ROUTES.createListing}>
                <PlusCircle data-icon="inline-start" aria-hidden="true" />
                Post a room
              </Link>
            </Button>
          </div>
        }
      />

      {/* Quick search + sort bar */}
      <form onSubmit={applyFilters} className="mb-6 space-y-4 rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink/5 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <Input
              value={filters.locality}
              onChange={(e) => setFilters((f) => ({ ...f, locality: e.target.value }))}
              placeholder="Search locality (e.g. andheri)"
              aria-label="Search locality"
              className="h-11 rounded-xl pl-10"
            />
          </div>
          <Input
            value={filters.city}
            onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
            placeholder="City (e.g. mumbai)"
            aria-label="City"
            className="h-11 rounded-xl"
          />
          <select
            aria-label="Sort listings"
            value={filters.sortBy}
            onChange={(e) => {
              const sortBy = e.target.value;
              setFilters((f) => ({ ...f, sortBy }));
              setApplied((f) => ({ ...f, sortBy }));
              setPage(1);
            }}
            className="h-11 rounded-xl border border-border bg-white px-3 text-sm text-ink"
          >
            <option value="newest">Sort: Newest</option>
            <option value="rent_asc">Rent: Low to High</option>
            <option value="rent_desc">Rent: High to Low</option>
            <option value="available_from">Available Soonest</option>
          </select>
          <div className="flex gap-2">
            <Button type="submit" className="h-11 flex-1">
              Apply
            </Button>
            <Button type="button" variant="outline" className="h-11" onClick={resetFilters} aria-label="Clear filters">
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {showFilters ? (
          <div className="grid gap-4 border-t border-border/70 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="f-min-rent">Min rent (₹)</Label>
              <Input
                id="f-min-rent"
                type="number"
                min={0}
                value={filters.minRent}
                onChange={(e) => setFilters((f) => ({ ...f, minRent: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-max-rent">Max rent (₹)</Label>
              <Input
                id="f-max-rent"
                type="number"
                min={0}
                value={filters.maxRent}
                onChange={(e) => setFilters((f) => ({ ...f, maxRent: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-listing-type">Listing type</Label>
              <select
                id="f-listing-type"
                value={filters.listingType}
                onChange={(e) => setFilters((f) => ({ ...f, listingType: e.target.value }))}
                className="flex h-10 w-full rounded-xl border border-border bg-white px-3 text-sm"
              >
                <option value="">Any</option>
                {LISTING_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {formatEnumLabel(t)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-prop-type">Property type</Label>
              <select
                id="f-prop-type"
                value={filters.propertyType}
                onChange={(e) => setFilters((f) => ({ ...f, propertyType: e.target.value }))}
                className="flex h-10 w-full rounded-xl border border-border bg-white px-3 text-sm"
              >
                <option value="">Any</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {formatEnumLabel(t)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-furnish">Furnishing</Label>
              <select
                id="f-furnish"
                value={filters.furnishingStatus}
                onChange={(e) => setFilters((f) => ({ ...f, furnishingStatus: e.target.value }))}
                className="flex h-10 w-full rounded-xl border border-border bg-white px-3 text-sm"
              >
                <option value="">Any</option>
                {FURNISHING_STATUSES.map((t) => (
                  <option key={t} value={t}>
                    {formatEnumLabel(t)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-occ">Occupancy</Label>
              <select
                id="f-occ"
                value={filters.occupancyType}
                onChange={(e) => setFilters((f) => ({ ...f, occupancyType: e.target.value }))}
                className="flex h-10 w-full rounded-xl border border-border bg-white px-3 text-sm"
              >
                <option value="">Any</option>
                {OCCUPANCY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-avail">Available by</Label>
              <Input
                id="f-avail"
                type="date"
                value={filters.availableFrom}
                onChange={(e) => setFilters((f) => ({ ...f, availableFrom: e.target.value }))}
              />
            </div>

            {amenitiesRes.status === "ready" ? (
              <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                <Label>Amenities</Label>
                <div className="flex flex-wrap gap-1.5">
                  {amenitiesRes.data.map((a) => {
                    const active = filters.amenities.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => toggleAmenity(a.id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          active ? "bg-ink text-white" : "bg-sand text-ink hover:bg-sand/80"
                        }`}
                      >
                        {a.name.replace(/_/g, " ")}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </form>

      {resource.status === "loading" ? (
        <ListSkeleton label="Loading properties" />
      ) : resource.status === "error" ? (
        <EmptyState
          icon={RefreshCw}
          title="Could not load properties"
          actions={
            <Button onClick={resource.reload}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
            </Button>
          }
        >
          <p role="alert">{errorMessage(resource.error)}</p>
        </EmptyState>
      ) : resource.data.listings.length === 0 ? (
        <EmptyState
          icon={Home}
          title="No rooms match your filters"
          actions={
            <Button variant="outline" onClick={resetFilters}>
              Clear filters
            </Button>
          }
        >
          <p>Try widening your budget range or clearing a few filters.</p>
        </EmptyState>
      ) : (
        <>
          <p className="mb-4 text-sm text-ink-soft" aria-live="polite">
            {resource.data.pagination.total} available {resource.data.pagination.total === 1 ? "property" : "properties"}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resource.data.listings.map((listing) => (
              <ListingCard
                key={listing.listingId}
                listing={listing}
                isSaved={savedIds.has(listing.listingId)}
                saving={savingId === listing.listingId}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>

          {resource.data.pagination.totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-4">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm text-ink-soft">
                Page {page} of {resource.data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= resource.data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
