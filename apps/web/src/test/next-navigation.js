import { vi } from "vitest";
/** Test-only stand-in for next/navigation. */
export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };
export let pathname = "/profile";
export let searchParams = new URLSearchParams();
export let params = {};
export function setNavigation(opts) {
    if (opts.path)
        pathname = opts.path;
    if (opts.params)
        params = opts.params;
    searchParams = new URLSearchParams(opts.search ?? "");
}
vi.mock("next/navigation", () => ({
    useRouter: () => router,
    usePathname: () => pathname,
    useSearchParams: () => searchParams,
    useParams: () => params,
}));
