import { Bookmark, Compass, HeartHandshake, MessageCircle, UserRound } from "lucide-react";
import { ROUTES } from "@/lib/routes";
export const MATCHING_NAV = [
    { href: ROUTES.discover, label: "Discover", icon: Compass, match: [ROUTES.discover] },
    { href: ROUTES.matches, label: "Matches", icon: HeartHandshake, match: [ROUTES.matches] },
    { href: ROUTES.chat, label: "Chat", icon: MessageCircle, match: [ROUTES.chat] },
    { href: ROUTES.saved, label: "Saved", icon: Bookmark, match: [ROUTES.saved] },
    { href: ROUTES.profile, label: "Profile", icon: UserRound, match: [ROUTES.profile] },
];
export const isNavActive = (item, pathname) => item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
