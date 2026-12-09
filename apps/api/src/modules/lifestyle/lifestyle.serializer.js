"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toSqlTime = exports.toHHmm = void 0;
exports.serializeLifestyle = serializeLifestyle;
exports.serializePreference = serializePreference;
/** "23:00:00" → "23:00" */
const toHHmm = (time) => (time ? time.slice(0, 5) : null);
exports.toHHmm = toHHmm;
/** "23:00" → "23:00:00" */
const toSqlTime = (time) => `${time}:00`;
exports.toSqlTime = toSqlTime;
function serializeLifestyle(lifestyle) {
    return {
        sleepTime: (0, exports.toHHmm)(lifestyle.sleepTime),
        wakeUpTime: (0, exports.toHHmm)(lifestyle.wakeupTime),
        cleaningFrequency: lifestyle.cleaningFrequency ?? null,
        smokingHabit: lifestyle.smokingHabit ?? null,
        drinkingHabit: lifestyle.drinkingHabit ?? null,
        workMode: lifestyle.workMode ?? null,
        guestFrequency: lifestyle.guestFrequency ?? null,
        partyFrequency: lifestyle.partyFrequency ?? null,
        noisePreference: lifestyle.noisePreference ?? null,
        petPreference: lifestyle.petPreference ?? null,
        privacyPreference: lifestyle.privacyPreference ?? null,
        temperaturePreference: lifestyle.temperaturePreference ?? null,
        hobbies: lifestyle.hobbies ?? [],
        updatedAt: lifestyle.updatedAt?.toISOString() ?? null,
    };
}
function serializePreference(p) {
    return {
        preferenceKey: p.preferenceKey,
        preferenceValue: p.preferenceValue,
        importanceLevel: p.importanceLevel,
        isNonNegotiable: Boolean(p.isNonNegotiable),
        updatedAt: p.updatedAt?.toISOString() ?? null,
    };
}
