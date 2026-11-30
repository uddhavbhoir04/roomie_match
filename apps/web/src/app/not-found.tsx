import Link from "next/link";

import { SimplePage } from "@/components/layout/simple-page";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SimplePage
      status="404"
      title="This room isn't available"
      intro="The page you're looking for doesn't exist or has moved."
    >
      <Button asChild size="xl">
        <Link href="/">Back to home</Link>
      </Button>
    </SimplePage>
  );
}
