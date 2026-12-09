"use client";

import Link from "next/link";
import { RefreshCw, Shield, ShieldCheck } from "lucide-react";

import { EmptyState } from "@/components/matching/states";
import { Button } from "@/components/ui/button";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { ROUTES } from "@/lib/routes";
import { getSafetyGuidelines } from "@/services/safety.service";

export function SafetyScreen() {
  const resource = useResource("safety-guidelines", (signal) => getSafetyGuidelines(signal));

  return (
    <div className="container-page max-w-4xl py-10 sm:py-14">
      <div className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5 sm:p-10">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-green-tint text-green-ink">
          <ShieldCheck className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          Roommate Safety Guidelines
        </h1>
        <p className="mt-2 max-w-2xl text-base text-ink-soft">
          Finding a flatmate should feel safe and transparent. Follow these practical steps before meeting someone or signing an agreement.
        </p>

        {resource.status === "loading" ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2" role="status" aria-label="Loading safety guidelines">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-32 animate-pulse rounded-2xl bg-sand" />
            ))}
          </div>
        ) : resource.status === "error" ? (
          <div className="mt-8">
            <EmptyState
              icon={RefreshCw}
              title="Could not load safety guidelines"
              actions={
                <Button onClick={resource.reload}>
                  <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
                </Button>
              }
            >
              <p role="alert">{errorMessage(resource.error)}</p>
            </EmptyState>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {resource.data.map((item) => (
              <li key={item.id} className="rounded-2xl bg-cream/70 p-5 ring-1 ring-ink/5">
                <div className="flex items-start gap-3">
                  <Shield className="mt-0.5 size-5 shrink-0 text-coral-ink" aria-hidden="true" />
                  <div>
                    <h2 className="font-heading text-base font-bold text-ink">{item.title}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{item.description}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-sm text-ink-soft">
          <p>In an emergency in India, dial 112 immediately.</p>
          <Button asChild variant="outline">
            <Link href={ROUTES.discover}>Back to RoomieMatch</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
