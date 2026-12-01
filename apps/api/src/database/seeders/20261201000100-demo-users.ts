/**
 * Development seed: six FICTIONAL users (the landing-page demo personas).
 * All emails use the reserved example.com domain; phone numbers are left empty.
 * Password for every demo account: SEED_USER_PASSWORD env var, default "DemoPass123".
 */
import { Op } from "sequelize";

import type { PreferenceKey } from "../../constants/lifestyle.js";
import {
  LifestylePreference,
  LifestyleProfile,
  sequelize,
  User,
  UserLocation,
  UserProfile,
} from "../../models/index.js";
import type { PreferenceValue } from "../../models/lifestyle-preference.js";
import { refreshCompletion } from "../../modules/profile/completion.service.js";
import { hashPassword } from "../../utils/password.js";
import type { Seeder } from "./index.js";

const DEMO_EMAIL_SUFFIX = ".demo@example.com";

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

type Pref = [PreferenceKey, PreferenceValue, "flexible" | "important" | "very_important", boolean];

const demoUsers = [
  {
    fullName: "Aanya Demo",
    slug: "aanya",
    profile: { age: 26, gender: "female", occupation: "Product Designer", companyName: "Demo Studio", foodPreference: "vegetarian", roomRequirement: "looking_for_room", budgetMin: 18000, budgetMax: 22000, moveIn: 30, bio: "Early riser, yoga before work, plants everywhere." },
    location: { city: "mumbai", preferredLocalities: ["powai", "andheri"] },
    lifestyle: { sleepTime: "22:30:00", wakeupTime: "06:30:00", cleaningFrequency: "daily", smokingHabit: "never", drinkingHabit: "never", workMode: "hybrid", guestFrequency: "rarely", partyFrequency: "never", noisePreference: "quiet", petPreference: "ok_with_pets", privacyPreference: "balanced", temperaturePreference: "moderate", hobbies: ["yoga", "plants", "reading"] },
    prefs: [["smoking_habit", "never", "very_important", true], ["sleep_time", "23:00", "important", false], ["cleaning_frequency", ["daily", "every_few_days"], "important", false], ["roommate_gender", "female", "very_important", true]] as Pref[],
  },
  {
    fullName: "Rohan Demo",
    slug: "rohan",
    profile: { age: 28, gender: "male", occupation: "Software Engineer", companyName: "Demo Tech", foodPreference: "non_vegetarian", roomRequirement: "either", budgetMin: 15000, budgetMax: 20000, moveIn: 45, bio: "Hybrid worker, weekend cook, occasional gamer." },
    location: { city: "mumbai", preferredLocalities: ["andheri", "goregaon"] },
    lifestyle: { sleepTime: "01:00:00", wakeupTime: "09:00:00", cleaningFrequency: "weekly", smokingHabit: "never", drinkingHabit: "socially", workMode: "hybrid", guestFrequency: "occasionally", partyFrequency: "rarely", noisePreference: "moderate", petPreference: "love_pets", privacyPreference: "balanced", temperaturePreference: "cool", hobbies: ["gaming", "cooking"] },
    prefs: [["smoking_habit", ["never", "outside_only"], "important", false], ["party_frequency", ["never", "rarely", "occasionally"], "flexible", false], ["roommate_age_range", { min: 23, max: 32 }, "important", false]] as Pref[],
  },
  {
    fullName: "Sana Demo",
    slug: "sana",
    profile: { age: 24, gender: "female", occupation: "MBA Student", companyName: null, foodPreference: "non_vegetarian", roomRequirement: "looking_for_room", budgetMin: 20000, budgetMax: 25000, moveIn: 20, bio: "Café hopper and cat person." },
    location: { city: "mumbai", preferredLocalities: ["bandra", "khar"] },
    lifestyle: { sleepTime: "23:30:00", wakeupTime: "08:00:00", cleaningFrequency: "every_few_days", smokingHabit: "never", drinkingHabit: "occasionally", workMode: "student", guestFrequency: "occasionally", partyFrequency: "occasionally", noisePreference: "moderate", petPreference: "have_pets", privacyPreference: "social", temperaturePreference: "no_preference", hobbies: ["cafés", "photography"] },
    prefs: [["pet_preference", ["have_pets", "love_pets", "ok_with_pets"], "very_important", true], ["guest_frequency", ["occasionally", "often"], "flexible", false], ["roommate_gender", "female", "important", false]] as Pref[],
  },
  {
    fullName: "Kabir Demo",
    slug: "kabir",
    profile: { age: 27, gender: "male", occupation: "Data Analyst", companyName: "Demo Analytics", foodPreference: "eggetarian", roomRequirement: "have_room", budgetMin: 10000, budgetMax: 14000, moveIn: 15, bio: "Runner, quiet evenings, tidy flat in Thane." },
    location: { city: "mumbai", preferredLocalities: ["thane"] },
    lifestyle: { sleepTime: "23:00:00", wakeupTime: "06:00:00", cleaningFrequency: "daily", smokingHabit: "never", drinkingHabit: "never", workMode: "office", guestFrequency: "rarely", partyFrequency: "never", noisePreference: "quiet", petPreference: "no_pets", privacyPreference: "very_private", temperaturePreference: "moderate", hobbies: ["running", "podcasts"] },
    prefs: [["party_frequency", "never", "very_important", true], ["drinking_habit", ["never", "occasionally"], "important", false], ["noise_preference", "quiet", "important", false]] as Pref[],
  },
  {
    fullName: "Priya Demo",
    slug: "priya",
    profile: { age: 25, gender: "female", occupation: "UX Researcher", companyName: "Demo Labs", foodPreference: "vegan", roomRequirement: "looking_for_room", budgetMin: 9000, budgetMax: 13000, moveIn: 60, bio: "Reader, early to bed, values privacy." },
    location: { city: "mumbai", preferredLocalities: ["vashi", "navi-mumbai"] },
    lifestyle: { sleepTime: "22:00:00", wakeupTime: "06:30:00", cleaningFrequency: "daily", smokingHabit: "never", drinkingHabit: "never", workMode: "remote", guestFrequency: "rarely", partyFrequency: "never", noisePreference: "quiet", petPreference: "love_pets", privacyPreference: "very_private", temperaturePreference: "warm", hobbies: ["reading", "baking"] },
    prefs: [["food_preference", ["vegan", "vegetarian"], "important", false], ["smoking_habit", "never", "very_important", true], ["wakeup_time", "07:00", "flexible", false]] as Pref[],
  },
  {
    fullName: "Arjun Demo",
    slug: "arjun",
    profile: { age: 29, gender: "male", occupation: "Chartered Accountant", companyName: "Demo & Co", foodPreference: "no_preference", roomRequirement: "have_room", budgetMin: 22000, budgetMax: 28000, moveIn: 10, bio: "Gym, music, friends over on weekends." },
    location: { city: "mumbai", preferredLocalities: ["powai"] },
    lifestyle: { sleepTime: "00:30:00", wakeupTime: "07:30:00", cleaningFrequency: "every_few_days", smokingHabit: "outside_only", drinkingHabit: "socially", workMode: "office", guestFrequency: "often", partyFrequency: "occasionally", noisePreference: "lively", petPreference: "ok_with_pets", privacyPreference: "social", temperaturePreference: "cool", hobbies: ["gym", "music"] },
    prefs: [] as Pref[],
  },
] as const;

export const demoUsersSeeder: Seeder = {
  async up() {
    const password = process.env.SEED_USER_PASSWORD ?? "DemoPass123";
    const passwordHash = await hashPassword(password);

    await sequelize.transaction(async (transaction) => {
      for (const demo of demoUsers) {
        const email = `${demo.slug}${DEMO_EMAIL_SUFFIX}`;
        const user = await User.create({ fullName: demo.fullName, email, phone: null, passwordHash }, { transaction });
        const { moveIn, ...profile } = demo.profile;
        await UserProfile.create({ userId: user.id, ...profile, moveInDate: inDays(moveIn) }, { transaction });
        await UserLocation.create(
          { userId: user.id, city: demo.location.city, preferredLocalities: [...demo.location.preferredLocalities] },
          { transaction },
        );
        await LifestyleProfile.create(
          { userId: user.id, ...demo.lifestyle, hobbies: [...demo.lifestyle.hobbies] },
          { transaction },
        );
        for (const [preferenceKey, preferenceValue, importanceLevel, isNonNegotiable] of demo.prefs) {
          await LifestylePreference.create(
            { userId: user.id, preferenceKey, preferenceValue, importanceLevel, isNonNegotiable },
            { transaction },
          );
        }
        await refreshCompletion(user.id, transaction);
      }
    });
  },

  async down() {
    // Hard delete (force) so emails are freed; child rows cascade.
    await User.destroy({ where: { email: { [Op.like]: `%${DEMO_EMAIL_SUFFIX}` } }, force: true });
  },
};
