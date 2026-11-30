export const siteConfig = {
  name: "RoomieMatch",
  tagline: "Find your space. Match your lifestyle.",
  description:
    "RoomieMatch helps you find flatmates in Mumbai who match your habits, budget and daily routine — sleep schedules, cleanliness, food, smoking, guests and more.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  launchCity: "Mumbai",
  launchAreas: ["Andheri", "Powai", "Bandra", "Thane", "Navi Mumbai"],
  copyrightYear: 2026,
  contactEmail: "hello@roomiematch.example",
  social: {
    instagram: "https://www.instagram.com/",
    linkedin: "https://www.linkedin.com/",
  },
} as const;

export type NavItem = { label: string; href: string };

export const mainNav: NavItem[] = [
  { label: "Home", href: "/#home" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Why RoomieMatch", href: "/#why" },
  { label: "Safety", href: "/#safety" },
];

export const footerNav = {
  product: [
    { label: "How it works", href: "/#how-it-works" },
    { label: "Lifestyle matching", href: "/#lifestyle" },
    { label: "Safety", href: "/#safety" },
    { label: "FAQ", href: "/#faq" },
  ],
  company: [
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
  ],
} satisfies Record<string, NavItem[]>;
