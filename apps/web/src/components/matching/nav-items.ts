import { Bookmark, Compass, HeartHandshake, MessageCircle, UserRound, type LucideIcon } from "lucide-react";

import { ROUTES } from "@/lib/routes";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Extra path prefixes that mark this item active. */
  match: string[];
}

export const MATCHING_NAV: NavItem[] = [
  { href: ROUTES.discover, label: "Discover", icon: Compass, match: [ROUTES.discover] },
  { href: ROUTES.matches, label: "Matches", icon: HeartHandshake, match: [ROUTES.matches] },
  { href: ROUTES.chat, label: "Chat", icon: MessageCircle, match: [ROUTES.chat] },
  { href: ROUTES.saved, label: "Saved", icon: Bookmark, match: [ROUTES.saved] },
  { href: ROUTES.profile, label: "Profile", icon: UserRound, match: [ROUTES.profile] },
];

export const isNavActive = (item: NavItem, pathname: string) =>
  item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
