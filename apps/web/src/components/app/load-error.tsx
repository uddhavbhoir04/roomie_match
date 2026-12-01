import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="container-page flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-bold text-ink">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-muted-foreground">{message}</p>
      <Button size="lg" className="mt-6" onClick={onRetry}>
        <RefreshCw data-icon="inline-start" aria-hidden="true" />
        Try again
      </Button>
    </div>
  );
}
