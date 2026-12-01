import type { User, UserLocation, UserProfile } from "../../models/index.js";

export interface ProfileDto {
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  profileImage: string | null;
  age: number | null;
  gender: string | null;
  occupation: string | null;
  companyName: string | null;
  bio: string | null;
  foodPreference: string | null;
  roomRequirement: string | null;
  moveInDate: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  currency: "INR";
  city: string | null;
  preferredLocalities: string[];
  latitude: number | null;
  longitude: number | null;
  profileCompletionPercentage: number;
  updatedAt: string | null;
}

export function serializeProfile(user: User, profile: UserProfile | null, location: UserLocation | null): ProfileDto {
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
