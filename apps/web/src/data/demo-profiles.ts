import type { DemoRoommateProfile } from "@/types/roommate";

/**
 * Fictional sample profiles for the landing page only.
 * These people do not exist and are not registered users.
 * Compatibility numbers are illustrative, not algorithm output.
 */
export const demoProfiles: DemoRoommateProfile[] = [
  {
    id: "demo-aanya",
    isDemo: true,
    name: "Aanya",
    age: 26,
    occupation: "Product Designer",
    preferredArea: "Powai",
    avatarSrc: "/avatars/aanya.svg",
    budget: { min: 18000, max: 22000 },
    sleep: { pattern: "early_bird", bedtime: "10:30 PM" },
    cleaning: "daily",
    tags: ["Vegetarian", "Non-smoker", "Yoga", "Plant parent"],
    sampleCompatibility: 92,
  },
  {
    id: "demo-rohan",
    isDemo: true,
    name: "Rohan",
    age: 28,
    occupation: "Software Engineer",
    preferredArea: "Andheri East",
    avatarSrc: "/avatars/rohan.svg",
    budget: { min: 15000, max: 20000 },
    sleep: { pattern: "night_owl", bedtime: "1:00 AM" },
    cleaning: "weekly",
    tags: ["Hybrid work", "Gamer", "Non-smoker", "Weekend cook"],
    sampleCompatibility: 87,
  },
  {
    id: "demo-sana",
    isDemo: true,
    name: "Sana",
    age: 24,
    occupation: "MBA Student",
    preferredArea: "Bandra West",
    avatarSrc: "/avatars/sana.svg",
    budget: { min: 20000, max: 25000 },
    sleep: { pattern: "regular", bedtime: "11:30 PM" },
    cleaning: "every_few_days",
    tags: ["Café hopper", "Cat lover", "Occasional guests", "Non-veg"],
    sampleCompatibility: 84,
  },
  {
    id: "demo-kabir",
    isDemo: true,
    name: "Kabir",
    age: 27,
    occupation: "Data Analyst",
    preferredArea: "Thane West",
    avatarSrc: "/avatars/kabir.svg",
    budget: { min: 10000, max: 14000 },
    sleep: { pattern: "regular", bedtime: "11:00 PM" },
    cleaning: "daily",
    tags: ["Runner", "Teetotaler", "Quiet home", "Eggetarian"],
    sampleCompatibility: 90,
  },
  {
    id: "demo-priya",
    isDemo: true,
    name: "Priya",
    age: 25,
    occupation: "UX Researcher",
    preferredArea: "Vashi, Navi Mumbai",
    avatarSrc: "/avatars/priya.svg",
    budget: { min: 9000, max: 13000 },
    sleep: { pattern: "early_bird", bedtime: "10:00 PM" },
    cleaning: "daily",
    tags: ["Vegan", "Pet-friendly", "Reader", "Likes privacy"],
    sampleCompatibility: 78,
  },
  {
    id: "demo-arjun",
    isDemo: true,
    name: "Arjun",
    age: 29,
    occupation: "Chartered Accountant",
    preferredArea: "Powai",
    avatarSrc: "/avatars/arjun.svg",
    budget: { min: 22000, max: 28000 },
    sleep: { pattern: "night_owl", bedtime: "12:30 AM" },
    cleaning: "every_few_days",
    tags: ["Gym", "Music", "Social drinker", "Weekend guests"],
    sampleCompatibility: 73,
  },
];

export const sleepPatternLabel = {
  early_bird: "Early bird",
  regular: "Regular hours",
  night_owl: "Night owl",
} as const;

export const cleaningLabel = {
  daily: "Tidies daily",
  every_few_days: "Every few days",
  weekly: "Weekly deep clean",
} as const;
