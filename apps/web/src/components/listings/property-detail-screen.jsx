"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Bookmark,
  Building2,
  CalendarDays,
  ExternalLink,
  Flag,
  MapPin,
  MessageCircle,
  RefreshCw,
  Sofa,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { UserAvatar } from "@/components/app/user-avatar";
import { EmptyState, LinkButton } from "@/components/matching/states";
import { VerifiedBadge } from "@/components/roommate/verified-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { chatRoute, profileRoute, ROUTES } from "@/lib/routes";
import { formatDate } from "@/lib/summaries";
import { LISTING_REPORT_REASONS } from "@/schemas/listings";
import {
  enquireListing,
  getListing,
  reportListing,
  resolveListingImageUrl,
} from "@/services/listings.service";
import { saveListing, unsaveListing } from "@/services/saved-listings.service";
import { useAuthStore } from "@/store/auth-store";

import { formatEnumLabel, formatINR } from "./listing-card";

export function PropertyDetailScreen() {
  const { listingId } = useParams();
  const router = useRouter();
  const meId = useAuthStore((s) => s.user?.id ?? null);
  const resource = useResource(listingId, (signal) => getListing(listingId, signal));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const [enquireOpen, setEnquireOpen] = useState(false);
  const [enquireMsg, setEnquireMsg] = useState("");
  const [enquiring, setEnquiring] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("FAKE_LISTING");
  const [reportDesc, setReportDesc] = useState("");
  const [reporting, setReporting] = useState(false);

  if (resource.status === "loading") {
    return (
      <div className="container-page max-w-5xl animate-pulse space-y-5 py-8" role="status" aria-label="Loading property">
        <div className="h-80 rounded-3xl bg-white" />
        <div className="h-48 rounded-3xl bg-white" />
      </div>
    );
  }

  if (resource.status === "error") {
    return (
      <div className="container-page max-w-xl py-10">
        <EmptyState
          icon={RefreshCw}
          title="Property unavailable"
          actions={
            <LinkButton href={ROUTES.discoverProperties} variant="default">
              Back to properties
            </LinkButton>
          }
        >
          <p role="alert">{errorMessage(resource.error)}</p>
        </EmptyState>
      </div>
    );
  }

  const l = resource.data;
  const isOwner = meId && l.owner?.userId === meId;
  const images = l.images ?? [];
  const mainImage = images[selectedIdx] ? resolveListingImageUrl(images[selectedIdx].imageUrl) : null;

  async function handleSaveToggle() {
    setSaving(true);
    try {
      if (saved) {
        await unsaveListing(l.listingId);
        setSaved(false);
        toast.success("Removed from saved listings");
      } else {
        await saveListing(l.listingId);
        setSaved(true);
        toast.success("Saved to your listings");
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleEnquire(e) {
    e.preventDefault();
    if (enquireMsg.trim().length < 5) {
      toast.error("Please enter at least 5 characters.");
      return;
    }
    setEnquiring(true);
    try {
      const res = await enquireListing(l.listingId, enquireMsg.trim());
      setEnquireOpen(false);
      setEnquireMsg("");
      if (res.mode === "MATCH_CHAT" && res.conversationId) {
        toast.success("Opening your existing match conversation");
        router.push(chatRoute(res.conversationId));
      } else {
        toast.success("Enquiry sent to the listing owner");
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setEnquiring(false);
    }
  }

  async function handleReport(e) {
    e.preventDefault();
    if (reportDesc.trim().length < 10) {
      toast.error("Please describe the issue (at least 10 characters).");
      return;
    }
    setReporting(true);
    try {
      await reportListing(l.listingId, { reason: reportReason, description: reportDesc.trim() });
      setReportOpen(false);
      setReportDesc("");
      toast.success("Report submitted for moderation");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setReporting(false);
    }
  }

  return (
    <div className="container-page max-w-5xl py-6 sm:py-8">
      <Link
        href={ROUTES.discoverProperties}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to rooms
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {/* Gallery */}
          <section className="overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-ink/5">
            <div className="aspect-[16/10] w-full bg-sand">
              {mainImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={mainImage} alt={l.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-ink-soft">
                  <Building2 className="size-12 opacity-40" aria-hidden="true" />
                </div>
              )}
            </div>
            {images.length > 1 ? (
              <div className="flex gap-2 overflow-x-auto p-3">
                {images.map((img, i) => {
                  const url = resolveListingImageUrl(img.imageUrl);
                  return (
                    <button
                      key={img.imageId}
                      type="button"
                      onClick={() => setSelectedIdx(i)}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl ring-2 ${
                        i === selectedIdx ? "ring-coral" : "ring-transparent"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>

          {/* Details */}
          <section className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={l.status === "AVAILABLE" ? "success" : "sand"}>{l.status}</Badge>
              <Badge variant="sand">{formatEnumLabel(l.listingType)}</Badge>
              <Badge variant="sand">{formatEnumLabel(l.propertyType)}</Badge>
            </div>
            <h1 className="mt-3 font-heading text-2xl font-extrabold text-ink sm:text-3xl">{l.title}</h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-soft capitalize">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              {l.address} ({l.locality}, {l.city})
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-cream/70 p-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="flex items-center gap-1 text-xs text-ink-soft">
                  <BedDouble className="size-3.5" aria-hidden="true" /> Bedrooms
                </dt>
                <dd className="mt-0.5 font-bold text-ink">{l.totalBedrooms}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-ink-soft">
                  <Bath className="size-3.5" aria-hidden="true" /> Bathrooms
                </dt>
                <dd className="mt-0.5 font-bold text-ink">{l.totalBathrooms}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-ink-soft">
                  <Sofa className="size-3.5" aria-hidden="true" /> Furnishing
                </dt>
                <dd className="mt-0.5 font-bold text-ink">{formatEnumLabel(l.furnishingStatus)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-ink-soft">
                  <Users className="size-3.5" aria-hidden="true" /> Occupancy
                </dt>
                <dd className="mt-0.5 font-bold text-ink">{l.occupancyType}</dd>
              </div>
            </dl>

            <h2 className="mt-6 font-heading text-lg font-bold text-ink">About this place</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{l.description}</p>

            {l.amenities?.length ? (
              <>
                <h2 className="mt-6 font-heading text-lg font-bold text-ink">Amenities</h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {l.amenities.map((a) => (
                    <li key={a.id} className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-ink">
                      {a.name.replace(/_/g, " ")}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {l.latitude != null && l.longitude != null ? (
              <div className="mt-6 rounded-2xl border border-border/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-sm font-bold text-ink">Approximate map location</h2>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${l.latitude}&mlon=${l.longitude}#map=15/${l.latitude}/${l.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-coral-ink underline"
                  >
                    Open in OpenStreetMap <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : null}
          </section>
        </div>

        {/* Sidebar: Pricing, Owner & Actions */}
        <aside className="space-y-5">
          <section className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5">
            <p className="font-heading text-3xl font-extrabold text-ink">
              {formatINR(l.monthlyRent)}
              <span className="text-sm font-medium text-ink-soft"> / month</span>
            </p>
            <dl className="mt-4 space-y-2 border-t border-border/60 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Security deposit</dt>
                <dd className="font-semibold text-ink">{formatINR(l.securityDeposit)}</dd>
              </div>
              {l.maintenanceCharges != null ? (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Maintenance</dt>
                  <dd className="font-semibold text-ink">{formatINR(l.maintenanceCharges)} / mo</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="flex items-center gap-1 text-ink-soft">
                  <CalendarDays className="size-3.5" aria-hidden="true" /> Available from
                </dt>
                <dd className="font-semibold text-ink">{formatDate(l.availableFrom)}</dd>
              </div>
            </dl>

            {!isOwner ? (
              <div className="mt-6 space-y-2.5">
                <Button
                  size="lg"
                  className="w-full"
                  disabled={l.status !== "AVAILABLE"}
                  onClick={() => setEnquireOpen(true)}
                >
                  <MessageCircle data-icon="inline-start" aria-hidden="true" />
                  Contact owner
                </Button>
                <Button variant="outline" size="lg" className="w-full" disabled={saving} onClick={handleSaveToggle}>
                  <Bookmark data-icon="inline-start" className={saved ? "fill-current" : ""} aria-hidden="true" />
                  {saved ? "Saved" : "Save listing"}
                </Button>
                <Button variant="ghost" size="sm" className="w-full text-ink-soft" onClick={() => setReportOpen(true)}>
                  <Flag data-icon="inline-start" aria-hidden="true" />
                  Report listing
                </Button>
              </div>
            ) : null}
          </section>

          {l.owner ? (
            <section className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Listed by</p>
              <div className="mt-3 flex items-center gap-3">
                <UserAvatar name={l.owner.displayName} src={l.owner.profileImage} className="size-12 text-base" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate font-heading text-base font-bold text-ink">{l.owner.displayName}</p>
                    {l.owner.isIdentityVerified === true ? <VerifiedBadge /> : null}
                  </div>
                  <Link href={profileRoute(l.owner.userId)} className="text-xs font-semibold text-coral-ink underline">
                    View public profile
                  </Link>
                </div>
              </div>
            </section>
          ) : null}
        </aside>
      </div>

      {/* Contact Owner Dialog */}
      <Dialog open={enquireOpen} onOpenChange={setEnquireOpen}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-ink">Contact {l.owner?.displayName ?? "owner"}</DialogTitle>
            <DialogDescription className="text-sm text-ink-soft">
              Send an enquiry about &ldquo;{l.title}&rdquo;. If you&apos;ve already matched, you&apos;ll be taken to your chat.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEnquire} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="enquire-msg">Message</Label>
              <Textarea
                id="enquire-msg"
                rows={4}
                value={enquireMsg}
                onChange={(e) => setEnquireMsg(e.target.value)}
                placeholder="Hi, I'm looking to move in around January. Is this room still available?"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" onClick={() => setEnquireOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={enquiring}>
                {enquiring ? "Sending…" : "Send enquiry"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Listing Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-ink">Report this listing</DialogTitle>
            <DialogDescription className="text-sm text-ink-soft">
              Your report is confidential and helps keep RoomieMatch listings accurate.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReport} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="l-rep-reason">Reason</Label>
              <select
                id="l-rep-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-border bg-white px-3 text-sm"
              >
                {LISTING_REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="l-rep-desc">Details</Label>
              <Textarea
                id="l-rep-desc"
                rows={4}
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                placeholder="Describe what is inaccurate or suspicious (min 10 characters)…"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={reporting}>
                {reporting ? "Submitting…" : "Submit report"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
