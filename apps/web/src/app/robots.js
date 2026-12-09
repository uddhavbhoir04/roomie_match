import { siteConfig } from "@/lib/site-config";
export default function robots() {
    return {
        rules: { userAgent: "*", allow: "/", disallow: ["/login", "/register", "/forgot-password", "/onboarding", "/profile", "/api/"] },
        sitemap: `${siteConfig.url}/sitemap.xml`,
    };
}
