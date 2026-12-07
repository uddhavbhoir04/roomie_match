"use client";

import { Ban, Flag, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api/errors";
import { REPORT_REASONS, type ReportReason } from "@/schemas/chat";
import { reportUser } from "@/services/blocks.service";

const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  INAPPROPRIATE_BEHAVIOUR: "Inappropriate behaviour",
  HARASSMENT: "Harassment or bullying",
  SPAM: "Spam or unwanted promotion",
  FAKE_PROFILE: "Fake or misleading profile",
  SCAM: "Scam or financial fraud",
  OTHER: "Other safety concern",
};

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
              You won&apos;t see each other in discovery, saved profiles, chat or matches, and any match between you ends. They aren&apos;t told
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

/** Submit a confidential safety report against another user. */
export function ReportDialog({
  userId,
  name,
  triggerClassName,
}: {
  userId: string;
  name: string;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("INAPPROPRIATE_BEHAVIOUR");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setError("Please describe what happened (at least 10 characters).");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await reportUser(userId, { reason, description: trimmed });
      toast.success(`Thank you. Your report about ${name} has been submitted.`);
      setDescription("");
      setOpen(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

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
            <DialogTitle className="mt-2 text-xl font-bold text-ink">Report {name}</DialogTitle>
            <DialogDescription className="text-sm text-ink-soft">
              Your report is confidential — {name} will not be told who reported them. If you&apos;re in immediate danger, call 112.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`report-reason-${userId}`}>Reason</Label>
              <select
                id={`report-reason-${userId}`}
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
                className="flex h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {REPORT_REASON_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`report-desc-${userId}`}>Details</Label>
              <Textarea
                id={`report-desc-${userId}`}
                rows={4}
                maxLength={2000}
                placeholder="Tell us what happened (minimum 10 characters)…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {error ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" size="lg" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="lg" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit report"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
