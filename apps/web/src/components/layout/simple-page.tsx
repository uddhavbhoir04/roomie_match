import { Badge } from "@/components/ui/badge";

import { SiteShell } from "./site-shell";

interface SimplePageProps {
  eyebrow?: string;
  title: string;
  intro?: React.ReactNode;
  status?: string;
  children?: React.ReactNode;
}

/** Shared layout for secondary pages (legal, about, coming-soon states). */
export function SimplePage({ eyebrow, title, intro, status, children }: SimplePageProps) {
  return (
    <SiteShell>
      <section className="section-y">
        <div className="container-page max-w-3xl">
          {status ? (
            <Badge variant="coral" className="mb-4 h-6 px-2.5">
              {status}
            </Badge>
          ) : null}
          {eyebrow ? (
            <p className="text-sm font-semibold tracking-wide text-coral-ink uppercase">{eyebrow}</p>
          ) : null}
          <h1 className="mt-2 text-4xl font-extrabold text-ink sm:text-5xl">{title}</h1>
          {intro ? (
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{intro}</p>
          ) : null}
          {children ? (
            <div className="mt-10 space-y-6 text-[1.0625rem] leading-relaxed text-ink-soft [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
              {children}
            </div>
          ) : null}
        </div>
      </section>
    </SiteShell>
  );
}
