import { initials } from "@/components/app/user-avatar";
import { cn } from "@/lib/utils";

/**
 * A user's photo, or a branded initials placeholder (photo uploads aren't available yet, so most
 * profiles have none). Arbitrary https URLs can't go through next/image without a remotePatterns
 * allow-list, so a lazily-decoded <img> is used.
 */
export function ProfilePhoto({
  name,
  src,
  className,
  alt,
  priority = false,
  initialsClassName,
}: {
  name: string;
  src: string | null | undefined;
  className?: string;
  alt?: string;
  priority?: boolean;
  initialsClassName?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-lavender-tint", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-provided https URL (see component docs)
        <img
          src={src}
          alt={alt ?? `Photo of ${name}`}
          className="size-full object-cover"
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
        />
      ) : (
        <div
          {...(alt === "" ? { "aria-hidden": true } : { role: "img", "aria-label": alt ?? `${name} hasn't added a photo yet` })}
          className="grid size-full place-items-center bg-[radial-gradient(circle_at_30%_20%,var(--rm-coral-tint),transparent_55%),radial-gradient(circle_at_80%_90%,color-mix(in_oklch,var(--rm-lavender),white_35%),var(--rm-lavender-tint))]"
        >
          <span className={cn("font-heading text-5xl font-extrabold text-lavender-ink/80", initialsClassName)} aria-hidden="true">
            {initials(name.replace(/\.$/, ""))}
          </span>
        </div>
      )}
    </div>
  );
}
