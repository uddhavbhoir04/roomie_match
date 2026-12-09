import { formatTime } from "@/components/forms/time-select";
import { labelFor } from "@/constants/options";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { budgetText, cityLabel, formatDate, localityLabels } from "@/lib/summaries";
/**
 * Presentation helpers for other users' cards. These only FORMAT what the API returns —
 * compatibility scores and explanations always come from the server and are never computed here.
 */
export const CATEGORY_LABELS = {
    sleep: "Sleep schedule",
    cleaning: "Cleaning habits",
    budget: "Budget",
    smokingDrinking: "Smoking & drinking",
    guestsParties: "Guests & parties",
    workRoutine: "Work routine",
    food: "Food",
    pets: "Pets",
    hobbies: "Hobbies",
};
/** Qualitative band for a server-provided score (used for colour and screen-reader text). */
export function scoreBand(score) {
    if (score >= 85)
        return { label: "Great fit", tone: "great" };
    if (score >= 70)
        return { label: "Good fit", tone: "good" };
    if (score >= 50)
        return { label: "Some differences", tone: "fair" };
    return { label: "Big differences", tone: "low" };
}
export const nameWithAge = (p) => (p.age ? `${p.displayName}, ${p.age}` : p.displayName);
/** "Andheri, Goregaon · Mumbai" */
export function locationText(p, maxLocalities = 2) {
    const localities = localityLabels(p.city, p.preferredLocalities);
    const shown = localities.slice(0, maxLocalities).join(", ");
    const more = localities.length > maxLocalities ? ` +${localities.length - maxLocalities}` : "";
    const city = p.city ? cityLabel(p.city) : "";
    return [shown + more, city].filter(Boolean).join(" · ") || "—";
}
export const budgetLine = (p) => budgetText(p.budgetMin, p.budgetMax);
export const moveInLine = (p) => (p.moveInDate ? formatDate(p.moveInDate) : "Flexible");
export const roomLine = (p) => labelFor("roomRequirement", p.roomRequirement);
const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
/** Short lifestyle chips for a card, e.g. "Sleeps 11:00 PM", "Cleans every day". Missing answers are skipped. */
export function lifestyleTags(p) {
    const l = p.lifestyle;
    if (!l)
        return [];
    const tags = [];
    if (l.sleepTime)
        tags.push(`Sleeps ${formatTime(l.sleepTime)}`);
    if (l.wakeUpTime)
        tags.push(`Wakes ${formatTime(l.wakeUpTime)}`);
    if (l.cleaningFrequency)
        tags.push(`Cleaning: ${labelFor("cleaningFrequency", l.cleaningFrequency)}`);
    if (l.smokingHabit)
        tags.push(`Smoking: ${labelFor("smokingHabit", l.smokingHabit)}`);
    if (l.drinkingHabit)
        tags.push(`Drinking: ${labelFor("drinkingHabit", l.drinkingHabit)}`);
    if (l.petPreference)
        tags.push(`Pets: ${labelFor("petPreference", l.petPreference)}`);
    if (l.workMode)
        tags.push(labelFor("workMode", l.workMode));
    if (p.foodPreference)
        tags.push(labelFor("foodPreference", p.foodPreference));
    return tags;
}
export const hobbyLabels = (p) => (p.lifestyle?.hobbies ?? []).map(titleCase);
/** Full lifestyle facts for the profile page, grouped like onboarding. */
export function lifestyleSections(p) {
    const l = p.lifestyle;
    if (!l)
        return [];
    return [
        {
            title: "Daily routine",
            rows: [
                { label: "Usually asleep by", value: formatTime(l.sleepTime) },
                { label: "Usually up by", value: formatTime(l.wakeUpTime) },
                { label: "Work", value: labelFor("workMode", l.workMode) },
                { label: "Home atmosphere", value: labelFor("noisePreference", l.noisePreference) },
            ],
        },
        {
            title: "Home habits",
            rows: [
                { label: "Cleaning", value: labelFor("cleaningFrequency", l.cleaningFrequency) },
                { label: "Smoking", value: labelFor("smokingHabit", l.smokingHabit) },
                { label: "Drinking", value: labelFor("drinkingHabit", l.drinkingHabit) },
                { label: "Food", value: labelFor("foodPreference", p.foodPreference) },
            ],
        },
        {
            title: "Social life",
            rows: [
                { label: "Guests", value: labelFor("guestFrequency", l.guestFrequency) },
                { label: "Parties", value: labelFor("partyFrequency", l.partyFrequency) },
                { label: "Privacy", value: labelFor("privacyPreference", l.privacyPreference) },
                { label: "Pets", value: labelFor("petPreference", l.petPreference) },
                { label: "Temperature", value: labelFor("temperaturePreference", l.temperaturePreference) },
            ],
        },
    ];
}
/** "Matched on 2 Dec 2026" style date from an ISO timestamp. */
export function formatDateTime(iso) {
    if (!iso)
        return "—";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
/** Friendly messages for like/pass/save/block failures. */
export function actionErrorMessage(error) {
    if (error instanceof ApiError) {
        switch (error.code) {
            case "RATE_LIMITED":
                return "You're moving a little fast. Take a short break and try again in a few minutes.";
            case "ALREADY_MATCHED":
                return "You're already matched with this person.";
            case "PROFILE_INCOMPLETE":
                return "Finish your profile to like, pass or save profiles.";
            case "NOT_FOUND":
                return "This profile is no longer available.";
        }
        if (error.status === 404)
            return "This profile is no longer available.";
    }
    return errorMessage(error, "That didn't go through. Please try again.");
}
/** True when the target can't be acted on any more and should leave the deck. */
export const isGoneError = (error) => error instanceof ApiError && (error.status === 404 || error.code === "ALREADY_MATCHED");
export const isIncompleteError = (error) => error instanceof ApiError && error.code === "PROFILE_INCOMPLETE";
