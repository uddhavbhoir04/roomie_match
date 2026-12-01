"use client";

import { Check } from "lucide-react";

import type { Option } from "@/constants/options";
import { cn } from "@/lib/utils";

interface OptionCardsProps<V extends string> {
  name: string;
  options: Option<V>[];
  value: V | null | undefined;
  onChange: (value: V) => void;
  columns?: 1 | 2 | 3;
  invalid?: boolean;
  /** Compact = label only, pill-sized. */
  compact?: boolean;
}

/** Single-select radio cards. Native radios underneath for keyboard and screen-reader support. */
export function OptionCards<V extends string>({
  name,
  options,
  value,
  onChange,
  columns = 2,
  invalid,
  compact,
}: OptionCardsProps<V>) {
  return (
    <div
      role="radiogroup"
      className={cn(
        "grid gap-2.5",
        columns === 1 && "grid-cols-1",
        columns === 2 && "grid-cols-1 min-[420px]:grid-cols-2",
        columns === 3 && "grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3",
        compact && "grid-cols-2 min-[420px]:grid-cols-3",
      )}
    >
      {options.map((option) => {
        const checked = value === option.value;
        const Icon = option.icon;
        return (
          <label
            key={option.value}
            className={cn(
              "group relative flex cursor-pointer items-center gap-3 rounded-2xl border bg-white text-left transition-[border-color,box-shadow,background-color] duration-150",
              compact ? "min-h-12 justify-center px-3 py-2.5 text-center" : "min-h-16 px-4 py-3.5",
              "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
              checked ? "border-coral bg-coral-tint/40 shadow-soft" : "border-border hover:border-ink/25",
              invalid && !checked && "border-destructive/60",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {Icon && !compact ? (
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-xl transition-colors",
                  checked ? "bg-coral text-ink" : "bg-sand text-ink-soft",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="block text-[0.9375rem] font-semibold text-ink">{option.label}</span>
              {option.description && !compact ? (
                <span className="mt-0.5 block text-sm text-muted-foreground">{option.description}</span>
              ) : null}
            </span>
            {!compact ? (
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                  checked ? "border-coral bg-coral text-ink" : "border-ink/20",
                )}
              >
                {checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
              </span>
            ) : null}
          </label>
        );
      })}
    </div>
  );
}
