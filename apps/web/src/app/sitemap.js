import { siteConfig } from "@/lib/site-config";
const routes = ["", "/about", "/contact", "/privacy", "/terms"];
export default function sitemap() {
    return routes.map((route) => ({
        url: `${siteConfig.url}${route}`,
        changeFrequency: route === "" ? "weekly" : "monthly",
        priority: route === "" ? 1 : 0.5,
    }));
}
