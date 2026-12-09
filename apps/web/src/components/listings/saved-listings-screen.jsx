"use client";

import { Bookmark, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, LinkButton, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Button } from "@/components/ui/button";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { ROUTES } from "@/lib/routes";
import { getSavedListings, unsaveListing } from "@/services/saved-listings.service";

import { ListingCard } from "./listing-card";

export function SavedListingsScreen() {
  const [page, setPage] = useState(1);
  const [removingId, setRemovingId] = useState(null);
  const resource = useResource(`saved-listings:${page}`, (signal) => getSavedListings(page, 12, signal));

  async function handleRemove(listing) {
    setRemovingId(listing.listingId);
    try {
      await unsaveListing(listing.listingId);
      resource.setData((prev) => ({
        ...prev,
        savedListings: prev.savedListings.filter((s) => s.listing.listingId !== listing.listingId),
      }));
      toast.success("Removed from saved properties");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="container-page py-6 sm:py-8">
      <PageHeading title="Saved Properties" description="Rooms and shared flats you bookmarked." />

      {resource.status === "loading" ? (
        <ListSkeleton label="Loading saved properties" />
      ) : resource.status === "error" ? (
        <EmptyState
          icon={RefreshCw}
          title="Could not load saved properties"
          actions={
            <Button onClick={resource.reload}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
            </Button>
          }
        >
          <p role="alert">{errorMessage(resource.error)}</p>
        </EmptyState>
      ) : resource.data.savedListings.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved properties yet"
          actions={
            <LinkButton href={ROUTES.discoverProperties} variant="default">
              Browse available rooms
            </LinkButton>
          }
        >
          <p>Bookmark rooms you like while browsing so you can compare rent, deposits, and localities.</p>
        </EmptyState>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resource.data.savedListings.map((item) => (
              <ListingCard
                key={item.listing.listingId}
                listing={item.listing}
                isSaved
                saving={removingId === item.listing.listingId}
                onToggleSave={handleRemove}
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
