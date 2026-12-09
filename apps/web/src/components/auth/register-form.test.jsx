import "@/test/next-navigation";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/store/auth-store";
import { API, fail, http, ok, server, session } from "@/test/server";
import { RegisterForm } from "./register-form";
afterEach(() => useAuthStore.setState({ status: "idle", user: null, accessToken: null }));
async function fillValid(user) {
    await user.type(screen.getByLabelText("Full name"), "Rahul Sharma");
    await user.type(screen.getByLabelText("Email"), "Rahul@Example.com");
    await user.type(screen.getByLabelText(/Mobile number/), "98765 43210");
    await user.type(screen.getByLabelText("Password", { selector: "input" }), "SecurePassword123");
    await user.type(screen.getByLabelText("Confirm password"), "SecurePassword123");
    await user.click(screen.getByRole("checkbox"));
}
describe("RegisterForm", () => {
    it("shows client-side validation errors and does not call the API", async () => {
        const user = userEvent.setup();
        render(<RegisterForm />);
        await user.click(screen.getByRole("button", { name: "Create account" }));
        expect(await screen.findByText("Enter your full name")).toBeInTheDocument();
        expect(screen.getByText("Please accept the Terms and Privacy Policy")).toBeInTheDocument();
        expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    });
    it("flags mismatched passwords", async () => {
        const user = userEvent.setup();
        render(<RegisterForm />);
        await user.type(screen.getByLabelText("Password", { selector: "input" }), "SecurePassword123");
        await user.type(screen.getByLabelText("Confirm password"), "Different123");
        await user.click(screen.getByRole("button", { name: "Create account" }));
        expect(await screen.findByText("Passwords don't match")).toBeInTheDocument();
    });
    it("submits normalised data, stores the session in memory, and disables the button while busy", async () => {
        let body = {};
        server.use(http.post(`${API}/v1/auth/register`, async ({ request }) => {
            body = (await request.json());
            return ok(session(), "Account created successfully", 201);
        }));
        const user = userEvent.setup();
        render(<RegisterForm />);
        await fillValid(user);
        await user.click(screen.getByRole("button", { name: "Create account" }));
        await waitFor(() => expect(useAuthStore.getState().status).toBe("authenticated"));
        expect(body).toEqual({ fullName: "Rahul Sharma", email: "rahul@example.com", phone: "+919876543210", password: "SecurePassword123" });
        expect(screen.getByRole("button", { name: /Setting things up/ })).toBeDisabled();
        expect(JSON.stringify(localStorage)).not.toContain("access-token");
    });
    it("puts a 409 duplicate-email error on the email field", async () => {
        server.use(http.post(`${API}/v1/auth/register`, () => fail(409, "EMAIL_TAKEN", "An account with this email already exists", [{ field: "email", message: "Email is already registered" }])));
        const user = userEvent.setup();
        render(<RegisterForm />);
        await fillValid(user);
        await user.click(screen.getByRole("button", { name: "Create account" }));
        expect(await screen.findByText("Email is already registered")).toBeInTheDocument();
        expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled();
    });
    it("shows a friendly message on network failure", async () => {
        server.use(http.post(`${API}/v1/auth/register`, () => Response.error()));
        const user = userEvent.setup();
        render(<RegisterForm />);
        await fillValid(user);
        await user.click(screen.getByRole("button", { name: "Create account" }));
        expect(await screen.findByText(/couldn't reach RoomieMatch/)).toBeInTheDocument();
    });
});
