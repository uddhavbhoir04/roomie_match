import { vi } from "vitest";

/** Test-only stand-in for next/navigation. */
export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };
export let pathname = "/profile";
export let searchParams = new URLSearchParams();

export function setNavigation(opts: { path?: string; search?: string }) {
  if (opts.path) pathname = opts.path;
  searchParams = new URLSearchParams(opts.search ?? "");
}

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => pathname,
  useSearchParams: () => searchParams,
}));
