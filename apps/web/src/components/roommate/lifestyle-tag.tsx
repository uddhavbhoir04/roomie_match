import { cn } from "@/lib/utils";

export function LifestyleTag({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <li
      className={cn(
        "inline-flex items-center rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-ink",
        className,
      )}
    >
      {children}
    </li>
  );
}
