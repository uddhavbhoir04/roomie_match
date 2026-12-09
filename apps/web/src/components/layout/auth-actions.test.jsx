import "@/test/next-navigation";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/store/auth-store";
import { fakeUser } from "@/test/server";
import { AuthActions } from "./auth-actions";
afterEach(() => useAuthStore.setState({ status: "idle", user: null, accessToken: null }));
describe("AuthActions (public site header)", () => {
    it("shows Open app and the user's name when signed in", () => {
        useAuthStore.setState({ status: "authenticated", user: fakeUser, accessToken: "t" });
        render(<AuthActions variant="header"/>);
        expect(screen.getByRole("link", { name: /Open app/ })).toHaveAttribute("href", "/discover");
        expect(screen.getByRole("link", { name: /My profile \(Test Person\)/ })).toHaveAttribute("href", "/profile");
        expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
    });
    it("shows Login and Get Started when signed out", () => {
        useAuthStore.setState({ status: "anonymous" });
        render(<AuthActions variant="sheet"/>);
        expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
        expect(screen.getByRole("link", { name: "Get Started" })).toBeInTheDocument();
    });
    it("hides the buttons while the session is being restored (no flash of Login)", () => {
        useAuthStore.setState({ status: "loading" });
        render(<AuthActions variant="header"/>);
        expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument(); // aria-hidden + invisible
        expect(screen.queryByRole("link", { name: /Open app/ })).not.toBeInTheDocument();
    });
});
