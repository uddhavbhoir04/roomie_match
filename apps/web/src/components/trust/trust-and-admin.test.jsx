import { router, setNavigation } from "@/test/next-navigation";

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { AdminShell } from "@/components/admin/admin-shell";
import { AdminVerificationsScreen } from "@/components/admin/admin-verifications-screen";
import { AdminReportDetailScreen } from "@/components/admin/admin-reports-screen";
import { AdminUserDetailScreen } from "@/components/admin/admin-users-screen";
import { DiscoveryCard } from "@/components/matching/discovery-card";
import { SafetyScreen } from "@/components/trust/safety-screen";
import { VerificationScreen } from "@/components/trust/verification-screen";
import { VerifyEmailScreen } from "@/components/trust/verify-email-screen";
import { Toaster } from "@/components/ui/sonner";
import { useAuthStore } from "@/store/auth-store";
import { card, pagination, uid } from "@/test/matching-fixtures";
import { API, fail, fakeUser, http, ok, server } from "@/test/server";

function signIn(role = "user") {
  useAuthStore.setState({
    status: "authenticated",
    user: { ...fakeUser, role, isEmailVerified: false },
    accessToken: "token",
  });
}

beforeEach(() => {
  setNavigation({
    path: "/profile",
    search: "",
    params: {
      reportId: "00000000-0000-4000-8000-000000000030",
      userId: "00000000-0000-4000-8000-000000000040",
    },
  });
  useAuthStore.getState().clear();
});

describe("Email verification", () => {
  it("verifies a valid token from the URL", async () => {
    setNavigation({ search: "token=valid-token-12345" });
    server.use(
      http.post(`${API}/v1/auth/verify-email`, () => ok({ isEmailVerified: true }, "Email verified")),
    );

    render(<VerifyEmailScreen />);
    expect(await screen.findByRole("heading", { name: "Email verified" })).toBeInTheDocument();
  });

  it("handles expired verification link and allows resending when signed in", async () => {
    signIn("user");
    setNavigation({ search: "token=expired-token-12345" });
    let resent = false;
    server.use(
      http.post(`${API}/v1/auth/verify-email`, () => fail(400, "BAD_REQUEST", "Verification token has expired")),
      http.post(`${API}/v1/auth/send-verification-email`, () => {
        resent = true;
        return ok({ alreadyVerified: false, isEmailVerified: false, expiresInHours: 24 });
      }),
    );

    const user = userEvent.setup();
    render(
      <>
        <VerifyEmailScreen />
        <Toaster />
      </>,
    );

    expect(await screen.findByRole("heading", { name: "Verification link expired" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Resend verification email" }));
    await waitFor(() => expect(resent).toBe(true));
  });
});

describe("Identity verification & VerifiedBadge", () => {
  it("supports document upload and resubmission after rejection", async () => {
    signIn("user");
    server.use(
      http.get(`${API}/v1/verification/me`, () =>
        ok({
          status: "REJECTED",
          verification: {
            verificationId: uid(10),
            verificationType: "IDENTITY",
            status: "REJECTED",
            documentType: "PASSPORT",
            submittedAt: "2026-12-08T10:00:00.000Z",
            reviewedAt: "2026-12-08T11:00:00.000Z",
            rejectionReason: "Document is blurry.",
          },
          disclaimer: "Document verification confirms only that a submitted document was reviewed.",
        }),
      ),
      http.post(`${API}/v1/verification/resubmit`, () =>
        ok(
          {
            status: "PENDING",
            verification: {
              verificationId: uid(11),
              verificationType: "IDENTITY",
              status: "PENDING",
              documentType: "PASSPORT",
              submittedAt: "2026-12-09T10:00:00.000Z",
              reviewedAt: null,
              rejectionReason: null,
            },
            disclaimer: "Document verification confirms only that a submitted document was reviewed.",
          },
          "Resubmitted",
          201,
        ),
      ),
    );

    const user = userEvent.setup();
    render(
      <>
        <VerificationScreen />
        <Toaster />
      </>,
    );

    expect(await screen.findByText("Document is blurry.")).toBeInTheDocument();
    const file = new File(["%PDF-1.4"], "id.pdf", { type: "application/pdf" });
    await user.upload(screen.getByLabelText(/Identity document/), file);
    await user.click(screen.getByRole("button", { name: "Resubmit document" }));

    expect(await screen.findByText("Pending review")).toBeInTheDocument();
  });

  it("renders VerifiedBadge only when isIdentityVerified is true", () => {
    const { rerender } = render(<DiscoveryCard profile={card(1, { isIdentityVerified: false })} />);
    expect(screen.queryByText("Verified")).not.toBeInTheDocument();

    rerender(<DiscoveryCard profile={card(1, { isIdentityVerified: true })} />);
    expect(screen.getByText("Verified")).toBeInTheDocument();
  });
});

describe("Safety guidelines", () => {
  it("loads and renders guidelines from the API", async () => {
    server.use(
      http.get(`${API}/v1/safety/guidelines`, () =>
        ok({
          guidelines: [
            { id: "1", title: "Meet in public places first", description: "Choose a busy cafe." },
          ],
        }),
      ),
    );

    render(<SafetyScreen />);
    expect(await screen.findByText("Meet in public places first")).toBeInTheDocument();
  });
});

describe("Admin moderation", () => {
  it("denies access to non-admin users", () => {
    signIn("user");
    render(
      <AdminShell>
        <div>Secret Admin Content</div>
      </AdminShell>,
    );
    expect(screen.getByRole("heading", { name: "Access denied" })).toBeInTheDocument();
    expect(screen.queryByText("Secret Admin Content")).not.toBeInTheDocument();
  });

  it("allows admin to review verifications, moderate reports, and suspend users", async () => {
    signIn("admin");
    const vId = uid(20);
    const rId = uid(30);
    const uId = uid(40);
    let reviewed = false;
    let reportUpdated = false;
    let userSuspended = false;

    server.use(
      http.get(`${API}/v1/admin/verifications`, () =>
        ok({
          verifications: [
            {
              verificationId: vId,
              verificationType: "IDENTITY",
              status: "PENDING",
              documentType: "PASSPORT",
              documentMimeType: "application/pdf",
              documentSizeBytes: 2048,
              submittedAt: "2026-12-09T10:00:00.000Z",
              reviewedAt: null,
              rejectionReason: null,
              user: { userId: uId, fullName: "Rohan Das", email: "rohan@example.com" },
              reviewedBy: null,
            },
          ],
          pagination: pagination(1, 1, 15),
        }),
      ),
      http.get(`${API}/v1/admin/verifications/:id/document`, () => new Response(new Blob(["%PDF-1.4"]), { status: 200 })),
      http.patch(`${API}/v1/admin/verifications/:id/review`, () => {
        reviewed = true;
        return ok({
          verification: {
            verificationId: vId,
            verificationType: "IDENTITY",
            status: "APPROVED",
            documentType: "PASSPORT",
            documentMimeType: "application/pdf",
            documentSizeBytes: 2048,
            submittedAt: "2026-12-09T10:00:00.000Z",
            reviewedAt: "2026-12-09T11:00:00.000Z",
            rejectionReason: null,
            user: { userId: uId, fullName: "Rohan Das", email: "rohan@example.com" },
            reviewedBy: { userId: fakeUser.id, fullName: fakeUser.fullName },
          },
        });
      }),
      http.get(`${API}/v1/admin/reports/:id`, () =>
        ok({
          report: {
            reportId: rId,
            reason: "HARASSMENT",
            description: "Sent abusive messages.",
            status: "OPEN",
            moderationAction: null,
            resolutionNotes: null,
            resolvedAt: null,
            createdAt: "2026-12-09T10:00:00.000Z",
            reporter: { userId: uid(41), fullName: "Meera Iyer" },
            reportedUser: { userId: uId, fullName: "Rohan Das", accountStatus: "ACTIVE" },
            reviewedBy: null,
          },
        }),
      ),
      http.patch(`${API}/v1/admin/reports/:id/status`, () => {
        reportUpdated = true;
        return ok({
          report: {
            reportId: rId,
            reason: "HARASSMENT",
            description: "Sent abusive messages.",
            status: "RESOLVED",
            moderationAction: "WARNING_ISSUED",
            resolutionNotes: "Done",
            resolvedAt: "2026-12-09T11:00:00.000Z",
            createdAt: "2026-12-09T10:00:00.000Z",
            reporter: { userId: uid(41), fullName: "Meera Iyer" },
            reportedUser: { userId: uId, fullName: "Rohan Das", accountStatus: "ACTIVE" },
            reviewedBy: { userId: fakeUser.id, fullName: fakeUser.fullName },
          },
        });
      }),
      http.get(`${API}/v1/admin/users/:id`, () =>
        ok({
          user: {
            userId: uId,
            fullName: "Rohan Das",
            email: "rohan@example.com",
            role: "user",
            accountStatus: "ACTIVE",
            statusReason: null,
            statusUpdatedAt: null,
            isEmailVerified: true,
            createdAt: "2026-12-01T00:00:00.000Z",
          },
        }),
      ),
      http.patch(`${API}/v1/admin/users/:id/status`, () => {
        userSuspended = true;
        return ok({
          user: {
            userId: uId,
            fullName: "Rohan Das",
            email: "rohan@example.com",
            role: "user",
            accountStatus: "SUSPENDED",
            statusReason: "Policy violation",
            statusUpdatedAt: "2026-12-09T11:00:00.000Z",
            isEmailVerified: true,
            createdAt: "2026-12-01T00:00:00.000Z",
          },
        });
      }),
    );

    const user = userEvent.setup();
    render(
      <AdminShell>
        <AdminVerificationsScreen />
        <Toaster />
      </AdminShell>,
    );
    await user.click(await screen.findByRole("button", { name: "Review" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(reviewed).toBe(true));

    // Report detail moderation
    router.push.mockClear();
    const { unmount } = render(<AdminReportDetailScreen />);
    await user.click(await screen.findByRole("button", { name: "Save moderation update" }));
    await waitFor(() => expect(reportUpdated).toBe(true));
    unmount();

    // User suspension
    render(<AdminUserDetailScreen />);
    await user.click(await screen.findByRole("button", { name: "Suspend user" }));
    const suspDialog = await screen.findByRole("dialog");
    await user.type(within(suspDialog).getByLabelText("Reason"), "Policy violation");
    await user.click(within(suspDialog).getByRole("button", { name: "Confirm" }));
    await waitFor(() => expect(userSuspended).toBe(true));
  });
});
