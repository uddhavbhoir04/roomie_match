import { AlertCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
/** ARIA wiring for an input rendered inside <Field>. */
export function fieldA11y(id, error, hint) {
    const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ");
    return {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy || undefined,
    };
}
export function Field({ id, label, error, hint, optional, as = "field", className, children }) {
    const labelContent = (<>
      {label}
      {optional ? <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span> : null}
    </>);
    const messages = (<>
      {hint && !error ? (<p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>) : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </>);
    if (as === "group") {
        return (<fieldset className={cn("space-y-3", className)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}>
        <legend className="mb-3 text-[0.9375rem] font-semibold text-ink">{labelContent}</legend>
        {children}
        {messages}
      </fieldset>);
    }
    return (<div className={cn("space-y-2", className)}>
      <Label htmlFor={id} className="text-[0.9375rem] font-semibold text-ink">
        {labelContent}
      </Label>
      {children}
      {messages}
    </div>);
}
export function FieldError({ id, children }) {
    return (<p id={id} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true"/>
      <span>{children}</span>
    </p>);
}
