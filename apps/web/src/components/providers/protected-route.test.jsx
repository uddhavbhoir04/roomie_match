import { router, setNavigation } from "@/test/next-navigation";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/store/auth-store";
import { fakeUser } from "@/test/server";
import { ProtectedRoute } from "./protected-route";
afterEach(() => useAuthStore.setState({ status: "idle", user: null, accessToken: null }));
describe("ProtectedRoute", () => {
    it("shows a loader while the session is being restored", () => {
        useAuthStore.setState({ status: "loading" });
        render(<ProtectedRoute>secret</ProtectedRoute>);
        expect(screen.getByRole("status")).toHaveTextContent("Loading your account");
        expect(screen.queryByText("secret")).not.toBeInTheDocument();
    });
    it("redirects anonymous users to login with ?next", async () => {
        setNavigation({ path: "/profile/edit" });
        useAuthStore.setState({ status: "anonymous" });
        render(<ProtectedRoute>secret</ProtectedRoute>);
        await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login?next=%2Fprofile%2Fedit"));
        expect(screen.queryByText("secret")).not.toBeInTheDocument();
    });
    it("renders children for authenticated users", () => {
        useAuthStore.setState({ status: "authenticated", user: fakeUser, accessToken: "t" });
        render(<ProtectedRoute>secret</ProtectedRoute>);
        expect(screen.getByText("secret")).toBeInTheDocument();
    });
    it("offers a retry when the API is unreachable", () => {
        useAuthStore.setState({ status: "error" });
        render(<ProtectedRoute>secret</ProtectedRoute>);
        expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    });
});
