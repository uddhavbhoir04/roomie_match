"use client";

import { ChevronsUpDown, MapPin, X } from "lucide-react";
import { useState } from "react";

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface LocalityMultiSelectProps {
  id: string;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
  invalid?: boolean;
  describedBy?: string;
}

/** Searchable multi-select with removable chips. */
export function LocalityMultiSelect({ id, options, value, onChange, max = 10, invalid, describedBy }: LocalityMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const atMax = value.length >= max;

  const toggle = (v: string) => {
    if (value.includes(v)) onChange(value.filter((x) => x !== v));
    else if (!atMax) onChange([...value, v]);
  };

  return (
    <div className="space-y-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-listbox`}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={cn(
              "flex h-12 w-full items-center gap-2 rounded-xl border border-input bg-white px-4 text-left text-base outline-none transition-colors",
              "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              invalid && "border-destructive ring-3 ring-destructive/20",
            )}
          >
            <MapPin className="size-4 shrink-0 text-coral-ink" aria-hidden="true" />
            <span className={cn("flex-1 truncate", value.length ? "text-ink" : "text-muted-foreground")}>
              {value.length ? `${value.length} selected` : "Search neighbourhoods"}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent id={`${id}-listbox`} align="start" className="w-(--radix-popover-trigger-width) min-w-64 rounded-xl p-0">
          <Command>
            <CommandInput placeholder="Search neighbourhoods…" className="h-11 text-base" />
            <CommandList className="max-h-64">
              <CommandEmpty>No matching neighbourhood.</CommandEmpty>
              <CommandGroup>
                {options.map((option) => {
                  const selected = value.includes(option.value);
                  return (
                    <CommandItem
                      key={option.value}
                      value={option.label}
                      data-checked={selected}
                      disabled={!selected && atMax}
                      onSelect={() => toggle(option.value)}
                      className="min-h-11 text-[0.9375rem]"
                    >
                      {option.label}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="Selected neighbourhoods">
          {value.map((v) => (
            <li key={v}>
              <button
                type="button"
                onClick={() => toggle(v)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-coral-tint px-3 text-sm font-medium text-ink transition-colors hover:bg-coral/30 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                aria-label={`Remove ${labelOf(v)}`}
              >
                {labelOf(v)}
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-muted-foreground">
        {value.length}/{max} selected
      </p>
    </div>
  );
}
