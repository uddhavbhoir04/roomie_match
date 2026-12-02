"use client";

import { Ban, Flag, ShieldAlert } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Confirm before blocking — it hides both users from each other and ends any match. */
export function BlockDialog({
  name,
  pending,
  onConfirm,
  triggerClassName,
}: {
  name: string;
  pending: boolean;
  onConfirm: () => Promise<boolean>;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="ghost" size="lg" className={triggerClassName} onClick={() => setOpen(true)}>
        <Ban data-icon="inline-start" aria-hidden="true" /> Block
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-ink">Block {name}?</DialogTitle>
            <DialogDescription className="text-sm text-ink-soft">
              You won&apos;t see each other in discovery, saved profiles or matches, and any match between you ends. They aren&apos;t told
              that you blocked them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 gap-2 sm:gap-2">
            <Button type="button" variant="outline" size="lg" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="dark"
              size="lg"
              disabled={pending}
              onClick={async () => {
                if (await onConfirm()) setOpen(false);
              }}
            >
              {pending ? "Blocking…" : `Block ${name}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Reporting needs a moderation backend that doesn't exist yet — say so honestly and offer blocking. */
export function ReportDialog({ name, triggerClassName }: { name: string; triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="ghost" size="lg" className={triggerClassName} onClick={() => setOpen(true)}>
        <Flag data-icon="inline-start" aria-hidden="true" /> Report
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-md">
          <DialogHeader>
            <span className="grid size-11 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
              <ShieldAlert className="size-5" aria-hidden="true" />
            </span>
            <DialogTitle className="mt-2 text-xl font-bold text-ink">Reporting is coming soon</DialogTitle>
            <DialogDescription className="text-sm text-ink-soft">
              We&apos;re building in-app reports with a moderation team. Until then, if {name} makes you uncomfortable, block them — it
              takes effect immediately and they won&apos;t be told.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-ink-soft">If you&apos;re ever in immediate danger, call 112.</p>
          <DialogFooter className="mt-2">
            <Button type="button" size="lg" onClick={() => setOpen(false)}>
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
