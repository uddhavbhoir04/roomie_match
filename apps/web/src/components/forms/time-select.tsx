import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/** Every 30 minutes, values "HH:mm", labels "11:30 PM". */
export const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 ? "30" : "00";
  const value = `${String(h).padStart(2, "0")}:${m}`;
  const label = `${((h + 11) % 12) + 1}:${m} ${h < 12 ? "AM" : "PM"}`;
  return { value, label };
});

export const formatTime = (value: string | null | undefined) =>
  value ? (TIME_OPTIONS.find((t) => t.value === value)?.label ?? value) : "—";

type TimeSelectProps = Omit<React.ComponentProps<"select">, "value" | "onChange"> & {
  value: string | undefined;
  onChange: (value: string) => void;
};

/** Native select: the most reliable time picker on mobile. Keeps unusual saved values (e.g. 22:15) selectable. */
export function TimeSelect({ value, onChange, className, ...props }: TimeSelectProps) {
  const options = value && !TIME_OPTIONS.some((t) => t.value === value) ? [{ value, label: value }, ...TIME_OPTIONS] : TIME_OPTIONS;
  return (
    <div className="relative">
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-12 w-full appearance-none rounded-xl border border-input bg-white pr-10 pl-4 text-base text-ink outline-none transition-colors",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
          !value && "text-muted-foreground",
          className,
        )}
        {...props}
      >
        <option value="" disabled>
          Select a time
        </option>
        {options.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
    </div>
  );
}
