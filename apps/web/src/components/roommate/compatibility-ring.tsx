import { cn } from "@/lib/utils";

interface CompatibilityRingProps {
  value: number;
  size?: number;
  label?: string;
  className?: string;
  /** Size of the % label inside the ring (shrink it for small rings so "100%" fits). */
  textClassName?: string;
}

/** Circular score indicator. Colour shifts from lavender → green as the score rises. */
export function CompatibilityRing({
  value,
  size = 56,
  label = "sample match",
  className,
  textClassName = "text-sm",
}: CompatibilityRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = clamped >= 85 ? "var(--rm-green)" : clamped >= 75 ? "var(--rm-coral)" : "var(--rm-lavender)";

  return (
    <div
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${clamped}% ${label}`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--rm-sand)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped / 100)}
        />
      </svg>
      <span className={cn("absolute font-heading font-bold text-ink", textClassName)} aria-hidden="true">
        {clamped}%
      </span>
    </div>
  );
}
