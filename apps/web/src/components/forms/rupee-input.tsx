import { cn } from "@/lib/utils";

const inr = new Intl.NumberFormat("en-IN");

type RupeeInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "type"> & {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
};

/** Whole-rupee amount input with Indian digit grouping (₹18,000). Emits a number. */
export function RupeeInput({ value, onChange, className, ...props }: RupeeInputProps) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base font-medium text-ink-soft" aria-hidden="true">
        ₹
      </span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value === undefined || Number.isNaN(value) ? "" : inr.format(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 7);
          onChange(digits ? Number(digits) : undefined);
        }}
        className={cn(
          "h-12 w-full rounded-xl border border-input bg-white pr-4 pl-9 text-base text-ink outline-none transition-colors placeholder:text-muted-foreground",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export const formatRupees = (value: number | null | undefined) => (value == null ? "—" : `₹${inr.format(value)}`);
