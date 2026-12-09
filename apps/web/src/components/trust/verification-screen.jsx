"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle2, Clock, FileText, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { LoadError } from "@/components/app/load-error";
import { PageLoader } from "@/components/app/page-loader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import { ROUTES } from "@/lib/routes";
import { DOCUMENT_TYPES } from "@/schemas/trust";
import { getMyVerification, resubmitVerification, submitVerification } from "@/services/verification.service";
import { useAuthStore } from "@/store/auth-store";

const DOC_LABELS = {
  PASSPORT: "Passport",
  DRIVING_LICENCE: "Driving Licence",
  VOTER_ID: "Voter ID",
  COLLEGE_OR_WORK_ID: "College or Work ID",
};

const STATUS_META = {
  NOT_SUBMITTED: { label: "Not submitted", variant: "sand", icon: ShieldCheck },
  PENDING: { label: "Pending review", variant: "lavender", icon: Clock },
  APPROVED: { label: "Approved", variant: "success", icon: CheckCircle2 },
  REJECTED: { label: "Rejected", variant: "coral", icon: AlertCircle },
  RESUBMISSION_REQUIRED: { label: "Resubmission required", variant: "coral", icon: AlertCircle },
};

export function VerificationScreen() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const resource = useResource(userId, (signal) => getMyVerification(signal));
  const [documentType, setDocumentType] = useState("PASSPORT");
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const previewUrl = useMemo(() => {
    if (!file || !file.type.startsWith("image/")) return null;
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (resource.status === "loading") return <PageLoader label="Loading verification status…" />;
  if (resource.status === "error") return <LoadError message={errorMessage(resource.error)} onRetry={resource.reload} />;

  const { status, verification, disclaimer } = resource.data;
  const meta = STATUS_META[status] ?? STATUS_META.NOT_SUBMITTED;
  const StatusIcon = meta.icon;
  const canSubmit = status === "NOT_SUBMITTED";
  const canResubmit = status === "REJECTED" || status === "RESUBMISSION_REQUIRED";

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      toast.error("Please choose a JPG, PNG, or PDF document.");
      return;
    }
    setSubmitting(true);
    try {
      const next = canResubmit
        ? await resubmitVerification({ documentType, file })
        : await submitVerification({ documentType, file });
      resource.setData(() => next);
      setFile(null);
      toast.success("Verification document submitted for review.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-page max-w-3xl space-y-6 py-6 sm:py-10">
      <section className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
              <StatusIcon className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-ink">Identity verification</h1>
              <p className="text-sm text-ink-soft">Optional verification helps build trust before meeting potential flatmates.</p>
            </div>
          </div>
          <Badge variant={meta.variant}>{meta.label}</Badge>
        </div>

        <p className="mt-4 rounded-2xl bg-sand/70 p-4 text-xs leading-relaxed text-ink-soft">
          {disclaimer} Uploaded documents are stored privately for authorized reviewers only and are never shared with other users.
        </p>

        {verification ? (
          <dl className="mt-5 grid gap-3 rounded-2xl border border-border/70 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-ink-soft">Document type</dt>
              <dd className="font-semibold text-ink">{DOC_LABELS[verification.documentType] ?? verification.documentType}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">Submitted</dt>
              <dd className="font-semibold text-ink">{formatDateTime(verification.submittedAt)}</dd>
            </div>
            {verification.reviewedAt ? (
              <div>
                <dt className="text-xs text-ink-soft">Reviewed</dt>
                <dd className="font-semibold text-ink">{formatDateTime(verification.reviewedAt)}</dd>
              </div>
            ) : null}
            {verification.rejectionReason ? (
              <div className="sm:col-span-2">
                <dt className="text-xs text-coral-ink">Reviewer note</dt>
                <dd className="mt-0.5 font-medium text-ink">{verification.rejectionReason}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </section>

      {canSubmit || canResubmit ? (
        <section className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5 sm:p-8">
          <h2 className="font-heading text-xl font-bold text-ink">
            {canResubmit ? "Resubmit verification document" : "Submit an identity document"}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Accepted formats: JPG, PNG, or PDF up to 5 MB. We do not collect Aadhaar numbers.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="doc-type">Document type</Label>
              <select
                id="doc-type"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {DOCUMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {DOC_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doc-file">Identity document (JPG, PNG, or PDF)</Label>
              <input
                id="doc-file"
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full rounded-xl border border-border bg-cream/40 px-3 py-2.5 text-sm text-ink file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
            </div>

            {file ? (
              <div className="rounded-2xl bg-sand/60 p-4">
                {previewUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={previewUrl} alt="Selected document preview" className="max-h-56 rounded-xl object-contain" />
                ) : (
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    <FileText className="size-4 text-coral-ink" aria-hidden="true" />
                    {file.name} ({Math.round(file.size / 1024)} KB)
                  </p>
                )}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <Button type="submit" size="lg" disabled={submitting}>
                <Upload data-icon="inline-start" aria-hidden="true" />
                {submitting ? "Submitting…" : canResubmit ? "Resubmit document" : "Submit for review"}
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href={ROUTES.profile}>Back to profile</Link>
              </Button>
            </div>
          </form>
        </section>
      ) : (
        <div className="flex justify-between">
          <Button variant="outline" onClick={resource.reload}>
            <RefreshCw data-icon="inline-start" aria-hidden="true" /> Refresh status
          </Button>
          <Button asChild>
            <Link href={ROUTES.profile}>Back to profile</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
