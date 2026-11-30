import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

import { SimplePage } from "./simple-page";

/** Honest placeholder for flows that are planned but not built (no fake forms). */
export function ComingSoon({ title, intro }: { title: string; intro: string }) {
  return (
    <SimplePage status="Coming soon" title={title} intro={intro}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="xl">
          <Link href="/#how-it-works">See how it will work</Link>
        </Button>
        <Button asChild size="xl" variant="outline" className="bg-white">
          <Link href="/">
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Back to home
          </Link>
        </Button>
      </div>
    </SimplePage>
  );
}
