import { ProfileEditor } from "@/components/profile/profile-editor";
export const metadata = { title: "Edit profile", robots: { index: false, follow: false } };
export default function EditProfilePage() {
    return <ProfileEditor />;
}
