import { formatRupees } from "@/components/forms/rupee-input";
import { formatTime } from "@/components/forms/time-select";
import { CITIES, LOCALITIES } from "@/constants/enums";
import { labelFor, preferenceMeta } from "@/constants/options";
const text = (v) => (v && v.trim() ? v.trim() : "—");
export const cityLabel = (city) => CITIES.find((c) => c.value === city)?.label ?? text(city);
export const localityLabels = (city, values) => (values ?? []).map((v) => LOCALITIES[city ?? ""]?.find((l) => l.value === v)?.label ?? v);
export function formatDate(iso) {
    if (!iso)
        return "—";
    const d = new Date(`${iso}T00:00:00`);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
export const budgetText = (min, max) => min == null && max == null ? "—" : `${formatRupees(min)} – ${formatRupees(max)} / month`;
export function basicRows(b = {}) {
    return [
        { label: "Age", value: b.age ? String(b.age) : "—" },
        { label: "Gender", value: labelFor("gender", b.gender) },
        { label: "Occupation", value: text(b.occupation) },
        { label: "Company / college", value: text(b.companyName) },
        { label: "Food", value: labelFor("foodPreference", b.foodPreference) },
        { label: "Bio", value: text(b.bio) },
    ];
}
export function locationRows(l = {}) {
    const localities = localityLabels(l.city, l.preferredLocalities);
    return [
        { label: "City", value: cityLabel(l.city) },
        { label: "Neighbourhoods", value: localities.length ? localities.join(", ") : "—" },
        { label: "Budget", value: budgetText(l.budgetMin, l.budgetMax) },
        { label: "Move-in", value: formatDate(l.moveInDate) },
        { label: "Looking for", value: labelFor("roomRequirement", l.roomRequirement) },
    ];
}
export function routineRows(r = {}) {
    return [
        { label: "Sleeps around", value: formatTime(r.sleepTime) },
        { label: "Wakes up around", value: formatTime(r.wakeUpTime) },
        { label: "Work", value: labelFor("workMode", r.workMode) },
        { label: "Home atmosphere", value: labelFor("noisePreference", r.noisePreference) },
    ];
}
export function habitsRows(h = {}) {
    return [
        { label: "Cleaning", value: labelFor("cleaningFrequency", h.cleaningFrequency) },
        { label: "Smoking", value: labelFor("smokingHabit", h.smokingHabit) },
        { label: "Drinking", value: labelFor("drinkingHabit", h.drinkingHabit) },
        { label: "Guests", value: labelFor("guestFrequency", h.guestFrequency) },
        { label: "Parties", value: labelFor("partyFrequency", h.partyFrequency) },
    ];
}
export function interestsRows(i = {}) {
    return [
        { label: "Pets", value: labelFor("petPreference", i.petPreference) },
        { label: "Privacy", value: labelFor("privacyPreference", i.privacyPreference) },
        { label: "Temperature", value: labelFor("temperaturePreference", i.temperaturePreference) },
        { label: "Hobbies", value: i.hobbies?.length ? i.hobbies.map((h) => h.charAt(0).toUpperCase() + h.slice(1)).join(", ") : "—" },
    ];
}
/** Human-readable preferred value for a preference. */
export function preferenceValueText(key, value) {
    const meta = preferenceMeta(key);
    if (!meta)
        return "—";
    if (meta.kind === "time" && typeof value === "string")
        return `by ${formatTime(value)}`;
    if (meta.kind === "range" && typeof value === "object" && !Array.isArray(value))
        return `${value.min}–${value.max} years`;
    const values = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
    const labels = values.map((v) => meta.options?.find((o) => o.value === v)?.label ?? v);
    return labels.length ? labels.join(" · ") : "—";
}
