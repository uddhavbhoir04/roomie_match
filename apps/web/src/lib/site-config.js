export const siteConfig = {
    name: "FlatBuddy",
    tagline: "Your next flatmate starts here.",
    description: "FlatBuddy helps you find compatible flatmates in Mumbai who match your habits, budget and daily routine — sleep schedules, cleanliness, food, smoking, guests and more.",
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    launchCity: "Mumbai",
    launchAreas: ["Andheri", "Powai", "Bandra", "Thane", "Navi Mumbai"],
    copyrightYear: 2026,
    contactEmail: "hello@flatbuddy.example",
    social: {
        instagram: "https://www.instagram.com/",
        linkedin: "https://www.linkedin.com/",
    },
};
export const mainNav = [
    { label: "Home", href: "/#home" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "Why FlatBuddy", href: "/#why" },
    { label: "Safety", href: "/#safety" },
];
export const footerNav = {
    product: [
        { label: "How it works", href: "/#how-it-works" },
        { label: "Lifestyle matching", href: "/#lifestyle" },
        { label: "Safety guidelines", href: "/safety" },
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
};
