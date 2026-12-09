import { ProfileDashboard } from "@/components/profile/profile-dashboard";
export const metadata = {
    title: "My profile",
    robots: { index: false, follow: false },
};
export default function ProfilePage() {
    return <ProfileDashboard />;
}
