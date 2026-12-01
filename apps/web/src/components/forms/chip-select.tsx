"use client";

import { Check, Plus, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Option } from "@/constants/options";
import { cn } from "@/lib/utils";

interface ChipSelectProps {
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
  /** Lets users add their own chips (e.g. hobbies). */
  allowCustom?: { label: string; maxLength: number };
  ariaLabel: string;
}

const sentenceCase = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

/** Multi-select toggle chips built on native checkboxes. */
export function ChipSelect({ options, value, onChange, max, allowCustom, ariaLabel }: ChipSelectProps) {
  const [draft, setDraft] = useState("");
  const custom = value.filter((v) => !options.some((o) => o.value === v));
  const all: Option[] = [...options, ...custom.map((v) => ({ value: v, label: sentenceCase(v) }))];
  const atMax = max !== undefined && value.length >= max;

  const toggle = (v: string) => {
    if (value.includes(v)) onChange(value.filter((x) => x !== v));
    else if (!atMax) onChange([...value, v]);
  };

  const addCustom = () => {
    const v = draft.trim().toLowerCase();
    if (!v || atMax) return;
    if (!value.includes(v)) onChange([...value, v]);
    setDraft("");
  };

  return (
    <div className="space-y-3">
      <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
        {all.map((option) => {
          const checked = value.includes(option.value);
          const isCustom = custom.includes(option.value);
          return (
            <label
              key={option.value}
              className={cn(
                "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
                "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                checked ? "border-coral bg-coral-tint text-ink" : "border-border bg-white text-ink-soft hover:border-ink/25",
                !checked && atMax && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                disabled={!checked && atMax}
                onChange={() => toggle(option.value)}
              />
              {checked ? (
                isCustom ? <X className="size-3.5" aria-hidden="true" /> : <Check className="size-3.5" aria-hidden="true" />
              ) : null}
              {option.label}
            </label>
          );
        })}
      </div>

      {allowCustom ? (
        <div className="flex gap-2">
          <Input
            value={draft}
            maxLength={allowCustom.maxLength}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder={allowCustom.label}
            aria-label={allowCustom.label}
            disabled={atMax}
          />
          <Button type="button" variant="outline" size="lg" className="h-12 shrink-0 bg-white" onClick={addCustom} disabled={!draft.trim() || atMax}>
            <Plus data-icon="inline-start" aria-hidden="true" />
            Add
          </Button>
        </div>
      ) : null}
      {max !== undefined ? (
        <p className="text-xs text-muted-foreground">
          {value.length}/{max} selected
        </p>
      ) : null}
    </div>
  );
}
