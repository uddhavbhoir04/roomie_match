import "@/test/next-navigation";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { API, fail, http, server } from "@/test/server";
import { LoginForm } from "./login-form";
async function submit(email = "a@example.com", password = "WrongPassword1") {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), email);
    await user.type(screen.getByLabelText("Password", { selector: "input" }), password);
    await user.click(screen.getByRole("button", { name: "Log in" }));
}
describe("LoginForm", () => {
    it("validates required fields", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);
        await user.click(screen.getByRole("button", { name: "Log in" }));
        expect(await screen.findByText("Enter your email address")).toBeInTheDocument();
        expect(screen.getByText("Enter your password")).toBeInTheDocument();
    });
    it("shows a generic message for invalid credentials", async () => {
        server.use(http.post(`${API}/v1/auth/login`, () => fail(401, "INVALID_CREDENTIALS", "Invalid email or password")));
        await submit();
        expect(await screen.findByText("That email and password don't match. Please try again.")).toBeInTheDocument();
    });
    it("explains rate limiting", async () => {
        server.use(http.post(`${API}/v1/auth/login`, () => fail(429, "RATE_LIMITED", "Too many failed login attempts.")));
        await submit();
        expect(await screen.findByText(/wait 15 minutes/)).toBeInTheDocument();
    });
    it("links to the forgot-password placeholder", () => {
        render(<LoginForm />);
        expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute("href", "/forgot-password");
    });
});
