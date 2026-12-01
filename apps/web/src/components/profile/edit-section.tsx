import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";

interface EditSectionProps {
  id?: string;
  title: string;
  description?: string;
  formId: string;
  saving: boolean;
  dirty?: boolean;
  children: React.ReactNode;
}

/** Card wrapper for one editable form. The Save button submits the form by id. */
export function EditSection({ id, title, description, formId, saving, dirty, children }: EditSectionProps) {
  return (
    <section id={id} aria-labelledby={`${formId}-title`} className="scroll-mt-24 rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-7">
      <div className="mb-6">
        <h2 id={`${formId}-title`} className="text-xl font-bold text-ink">
          {title}
        </h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
      <div className="mt-7 flex flex-col-reverse items-stretch gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-end">
        {dirty && !saving ? <p className="text-center text-sm text-coral-ink sm:mr-auto sm:text-left">You have unsaved changes</p> : null}
        <Button type="submit" form={formId} size="lg" disabled={saving}>
          {saving ? <Loader2 className="animate-spin" data-icon="inline-start" aria-hidden="true" /> : <Save data-icon="inline-start" aria-hidden="true" />}
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </section>
  );
}
