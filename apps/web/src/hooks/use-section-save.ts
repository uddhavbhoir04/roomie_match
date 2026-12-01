"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

/**
 * Per-section saving/dirty state for edit pages, plus a beforeunload guard while anything is unsaved.
 * `versions[section]` bumps after a successful save so only that form remounts with fresh server values.
 */
export function useSectionSaves(onSaved: () => void) {
  const [saving, setSaving] = useState<string | null>(null);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const [versions, setVersions] = useState<Record<string, number>>({});

  const anyDirty = Object.values(dirty).some(Boolean);
  useEffect(() => {
    if (!anyDirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [anyDirty]);

  const markDirty = useCallback((section: string) => (value: boolean) => setDirty((d) => (d[section] === value ? d : { ...d, [section]: value })), []);

  /** Wraps a save: errors propagate to the form (field errors / toast). */
  const save = useCallback(
    async (section: string, work: () => Promise<void>, successMessage: string) => {
      setSaving(section);
      try {
        await work();
        setDirty((d) => ({ ...d, [section]: false }));
        setVersions((v) => ({ ...v, [section]: (v[section] ?? 0) + 1 }));
        toast.success(successMessage);
        onSaved();
      } finally {
        setSaving(null);
      }
    },
    [onSaved],
  );

  const keyFor = useCallback((section: string) => `${section}-${versions[section] ?? 0}`, [versions]);

  return { saving, dirty, markDirty, save, keyFor };
}
