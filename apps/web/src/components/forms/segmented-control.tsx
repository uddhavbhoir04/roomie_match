"use client";

import type { Option } from "@/constants/options";
import { cn } from "@/lib/utils";

interface SegmentedControlProps<V extends string> {
  name: string;
  options: Option<V>[];
  value: V;
  onChange: (value: V) => void;
  ariaLabel: string;
  disabled?: boolean;
}

/** Compact single-select (radio) control, e.g. importance levels. */
export function SegmentedControl<V extends string>({ name, options, value, onChange, ariaLabel, disabled }: SegmentedControlProps<V>) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("grid grid-flow-col auto-cols-fr gap-1 rounded-xl bg-sand p-1", disabled && "opacity-50")}>
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.value}
            className={cn(
              "flex min-h-10 cursor-pointer items-center justify-center rounded-lg px-2 text-center text-[0.8125rem] font-semibold leading-tight transition-colors",
              "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
              checked ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:text-ink",
              disabled && "cursor-not-allowed",
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              value={option.value}
              checked={checked}
              disabled={disabled}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        );
      })}
    </div>
  );
}
