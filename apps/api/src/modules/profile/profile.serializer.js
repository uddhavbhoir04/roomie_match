"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializeProfile = serializeProfile;
function serializeProfile(user, profile, location) {
    return {
        userId: user.publicId,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        profileImage: profile?.profileImage ?? null,
        age: profile?.age ?? null,
        gender: profile?.gender ?? null,
        occupation: profile?.occupation ?? null,
        companyName: profile?.companyName ?? null,
        bio: profile?.bio ?? null,
        foodPreference: profile?.foodPreference ?? null,
        roomRequirement: profile?.roomRequirement ?? null,
        moveInDate: profile?.moveInDate ?? null,
        budgetMin: profile?.budgetMin ?? null,
        budgetMax: profile?.budgetMax ?? null,
        currency: "INR",
        city: location?.city ?? null,
        preferredLocalities: location?.preferredLocalities ?? [],
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        profileCompletionPercentage: profile?.profileCompletionPercentage ?? 0,
        updatedAt: profile?.updatedAt?.toISOString() ?? null,
    };
}
