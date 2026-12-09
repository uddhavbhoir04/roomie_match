"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.displayName = displayName;
exports.serializeProfileCard = serializeProfileCard;
/** "Aanya Sharma" → "Aanya S." (first name + last initial). */
function displayName(fullName) {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1)
        return parts[0] ?? "";
    return `${parts[0]} ${parts.at(-1).charAt(0).toUpperCase()}.`;
}
function serializeProfileCard(s, { compatibility, matched = false } = {}) {
    const l = s.lifestyle;
    return {
        userId: s.publicId,
        displayName: displayName(s.fullName),
        profileImage: s.profile.profileImage,
        age: s.profile.age,
        gender: s.profile.gender,
        occupation: s.profile.occupation,
        ...(matched ? { companyName: s.profile.companyName } : {}),
        bio: s.profile.bio,
        foodPreference: s.profile.foodPreference,
        roomRequirement: s.profile.roomRequirement,
        moveInDate: s.profile.moveInDate,
        budgetMin: s.profile.budgetMin,
        budgetMax: s.profile.budgetMax,
        currency: "INR",
        city: s.city,
        preferredLocalities: s.localities,
        lifestyle: l
            ? {
                sleepTime: l.sleepTime,
                wakeUpTime: l.wakeUpTime,
                cleaningFrequency: l.cleaningFrequency,
                smokingHabit: l.smokingHabit,
                drinkingHabit: l.drinkingHabit,
                workMode: l.workMode,
                guestFrequency: l.guestFrequency,
                partyFrequency: l.partyFrequency,
                noisePreference: l.noisePreference,
                petPreference: l.petPreference,
                privacyPreference: l.privacyPreference,
                temperaturePreference: l.temperaturePreference,
                hobbies: l.hobbies,
            }
            : null,
        ...(compatibility ? { compatibility } : {}),
    };
}
