import { cn } from "@/lib/utils";

export const initials = (name: string | null | undefined) =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("") || "?";

/** Initials avatar. Shows the profile image when one exists (uploads arrive in a later phase). */
export function UserAvatar({ name, src, className }: { name: string | null | undefined; src?: string | null; className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-lavender-tint font-heading font-bold text-lavender-ink",
        className ?? "size-10 text-sm",
      )}
      aria-hidden="true"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-provided https URL; not optimisable without remotePatterns
        <img src={src} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
