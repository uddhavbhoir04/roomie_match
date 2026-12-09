import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { router, setNavigation } from "@/test/next-navigation";
import { API, fakeUser, http, ok, server } from "@/test/server";
import { useAuthStore } from "@/store/auth-store";
import { pagination, renderInShell, signedInWithCompleteProfile } from "@/test/matching-fixtures";
import { DiscoverPropertiesScreen } from "./discover-properties-screen";
import { PropertyDetailScreen } from "./property-detail-screen";
import { CreateListingScreen } from "./create-listing-screen";
import { MyListingsScreen } from "./my-listings-screen";
import { SavedListingsScreen } from "./saved-listings-screen";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminListingsScreen } from "@/components/admin/admin-listings-screen";

function makeListing(overrides = {}) {
  return {
    listingId: "101",
    title: "Sunny Private Room in Andheri West",
    description: "Spacious private bedroom in a well-maintained 2BHK flat near metro.",
    listingType: "PRIVATE_ROOM",
    propertyType: "APARTMENT",
    city: "Mumbai",
    locality: "Andheri West",
    address: "Lokhandwala Complex, Andheri West, Mumbai",
    latitude: 19.1364,
    longitude: 72.8296,
    monthlyRent: 16000,
    securityDeposit: 35000,
    maintenanceCharges: 1200,
    currency: "INR",
    availableFrom: "2027-01-15",
    totalBedrooms: 2,
    totalBathrooms: 2,
    furnishingStatus: "FURNISHED",
    preferredTenantGender: "ANY",
    occupancyType: "SINGLE",
    status: "AVAILABLE",
    moderationStatus: "APPROVED",
    moderationReason: null,
    moderatedAt: null,
    images: [{ imageId: "1", imageUrl: "/uploads/room1.jpg", displayOrder: 0 }],
    amenities: [
      { id: 1, name: "WIFI", icon: "wifi" },
      { id: 2, name: "AIR_CONDITIONING", icon: "wind" },
    ],
    owner: {
      userId: "22",
      displayName: "Aarav Mehta",
      profileImage: null,
      isIdentityVerified: true,
    },
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("Phase 6B Property & Room Discovery", () => {
  it("renders /discover-properties with listings, server-side filters, and save toggle", async () => {
    signedInWithCompleteProfile();
    const calls = [];
    let saved = false;

    server.use(
      http.get(`${API}/v1/listings/amenities`, () =>
        ok({ amenities: [{ id: 1, name: "WIFI", icon: "wifi" }] }),
      ),
      http.get(`${API}/v1/saved-listings`, () =>
        ok({
          savedListings: [],
          pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
        }),
      ),
      http.get(`${API}/v1/listings`, ({ request }) => {
        const url = new URL(request.url);
        calls.push(url.searchParams.toString());
        return ok({
          listings: [makeListing()],
          pagination: pagination(1, 12, 1),
        });
      }),
      http.post(`${API}/v1/saved-listings/101`, () => {
        saved = true;
        return ok({ saved: true });
      }),
    );

    renderInShell(<DiscoverPropertiesScreen />);

    expect(await screen.findByText("Sunny Private Room in Andheri West")).toBeInTheDocument();
    expect(screen.getByText(/₹16,000/)).toBeInTheDocument();

    const user = userEvent.setup();
    const saveBtn = screen.getByRole("button", {
      name: /Save Sunny Private Room in Andheri West/i,
    });
    await user.click(saveBtn);

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: /Remove Sunny Private Room in Andheri West from saved/i,
        }),
      ).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/sort/i), "rent_asc");
    await waitFor(() => {
      expect(calls.some((q) => q.includes("sortBy=rent_asc"))).toBe(true);
    });
  });

  it("renders /properties/[listingId] and handles Contact Owner + Report Listing", async () => {
    signedInWithCompleteProfile();
    setNavigation({ path: "/properties/101", params: { listingId: "101" } });

    const pushSpy = vi.spyOn(router, "push");
    let reportedPayload = null;

    server.use(
      http.get(`${API}/v1/listings/101`, () => ok({ listing: makeListing() })),
      http.post(`${API}/v1/listings/101/enquire`, () =>
        ok({
          mode: "MATCH_CHAT",
          conversationId: "88",
          enquiry: {
            enquiryId: "1",
            listingId: "101",
            message: "Hi, is this room still available?",
            status: "SENT",
            createdAt: "2026-12-01T10:00:00.000Z",
          },
        }),
      ),
      http.post(`${API}/v1/listings/101/report`, async ({ request }) => {
        reportedPayload = await request.json();
        return ok({
          report: {
            reportId: "5",
            reason: reportedPayload.reason,
            status: "OPEN",
            createdAt: "2026-12-01T10:00:00.000Z",
          },
        });
      }),
    );

    renderInShell(<PropertyDetailScreen listingId="101" />);

    expect(await screen.findByText("Sunny Private Room in Andheri West")).toBeInTheDocument();
    expect(screen.getByText("Aarav Mehta")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /contact owner/i }));
    await user.type(
      await screen.findByLabelText(/message/i),
      "Hi, is this room still available from January?",
    );
    await user.click(screen.getByRole("button", { name: /send enquiry/i }));
    await waitFor(() => {
      expect(pushSpy).toHaveBeenCalledWith("/chat/88");
    });

    await user.click(screen.getByRole("button", { name: /report/i }));
    await user.type(
      await screen.findByLabelText(/details/i),
      "Price listed here does not match the description.",
    );
    await user.click(screen.getByRole("button", { name: /submit report/i }));

    await waitFor(() => {
      expect(reportedPayload).toMatchObject({
        reason: "FAKE_LISTING",
        description: "Price listed here does not match the description.",
      });
    });
  });

  it("walks through /create-listing 7-step wizard and submits listing + photo", async () => {
    signedInWithCompleteProfile();
    const pushSpy = vi.spyOn(router, "push");
    let createdBody = null;
    let uploadedCount = 0;

    server.use(
      http.get(`${API}/v1/listings/amenities`, () =>
        ok({ amenities: [{ id: 1, name: "WIFI", icon: "wifi" }] }),
      ),
      http.post(`${API}/v1/listings`, async ({ request }) => {
        createdBody = await request.json();
        return ok({ listing: makeListing({ listingId: "205", title: createdBody.title }) }, 201);
      }),
      http.post(`${API}/v1/listings/205/images`, () => {
        uploadedCount += 1;
        return ok({ image: { imageId: "9", imageUrl: "/uploads/new.jpg", displayOrder: 0 } }, 201);
      }),
    );

    renderInShell(<CreateListingScreen />);
    const user = userEvent.setup();

    // Step 1: Basic details
    await user.type(
      await screen.findByLabelText(/listing title/i),
      "Bright 1RK Studio near Powai Lake",
    );
    await user.type(
      screen.getByLabelText(/description/i),
      "Quiet studio apartment ideal for working professionals with lake view.",
    );
    await user.click(screen.getByRole("button", { name: /next/i }));

    // Step 2: Location
    await user.type(screen.getByLabelText(/locality/i), "Powai");
    await user.type(screen.getByLabelText(/address/i), "Hiranandani Gardens, Powai");
    await user.click(screen.getByRole("button", { name: /next/i }));

    // Step 3: Pricing
    await user.click(screen.getByRole("button", { name: /next/i }));

    // Step 4: Property info
    await user.click(screen.getByRole("button", { name: /next/i }));

    // Step 5: Amenities
    const wifiBtn = await screen.findByRole("button", { name: /wifi/i });
    await user.click(wifiBtn);
    await user.click(screen.getByRole("button", { name: /next/i }));

    // Step 6: Photos
    const file = new File(["img"], "room.png", { type: "image/png" });
    const fileInput = document.querySelector('input[type="file"]');
    await user.upload(fileInput, file);
    expect(await screen.findByText("Primary")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /next/i }));

    // Step 7: Review & Submit
    expect(screen.getByText(/Step 7: Review and submit/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /submit listing/i }));

    await waitFor(() => {
      expect(createdBody?.title).toBe("Bright 1RK Studio near Powai Lake");
      expect(createdBody?.amenityIds).toEqual([1]);
      expect(uploadedCount).toBe(1);
      expect(pushSpy).toHaveBeenCalledWith("/properties/205");
    });
  });

  it("renders /my-listings and supports marking occupied and deleting", async () => {
    signedInWithCompleteProfile();
    let current = makeListing({ status: "AVAILABLE", moderationStatus: "PENDING" });

    server.use(
      http.get(`${API}/v1/listings/my-listings`, () =>
        ok({ listings: [current], pagination: pagination(1, 12, 1) }),
      ),
      http.put(`${API}/v1/listings/101`, async ({ request }) => {
        const body = await request.json();
        current = { ...current, ...body };
        return ok({ listing: current });
      }),
      http.delete(`${API}/v1/listings/101`, () => ok({ deleted: true })),
    );

    renderInShell(<MyListingsScreen />);

    expect(await screen.findByText("Sunny Private Room in Andheri West")).toBeInTheDocument();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /mark occupied/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /mark available/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    await user.click(await screen.findByRole("button", { name: /delete listing/i }));
    await waitFor(() => {
      expect(screen.queryByText("Sunny Private Room in Andheri West")).not.toBeInTheDocument();
    });
  });

  it("renders /saved-listings and removes a saved property", async () => {
    signedInWithCompleteProfile();
    server.use(
      http.get(`${API}/v1/saved-listings`, () =>
        ok({
          savedListings: [
            { savedAt: "2026-12-01T10:00:00.000Z", listing: makeListing() },
          ],
          pagination: pagination(1, 12, 1),
        }),
      ),
      http.delete(`${API}/v1/saved-listings/101`, () => ok({ saved: false })),
    );

    renderInShell(<SavedListingsScreen />);

    expect(await screen.findByText("Sunny Private Room in Andheri West")).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /remove/i }));

    await waitFor(() => {
      expect(screen.getByText(/No saved properties yet/i)).toBeInTheDocument();
    });
  });

  it("denies non-admin users on /admin/listings and allows admins to approve a listing", async () => {
    // 1. Non-admin denied
    signedInWithCompleteProfile();
    const { unmount } = renderInShell(
      <AdminShell>
        <AdminListingsScreen />
      </AdminShell>,
    );
    expect(await screen.findByText(/Access denied/i)).toBeInTheDocument();
    unmount();

    // 2. Admin approves pending listing
    useAuthStore.setState({
      status: "authenticated",
      user: { ...fakeUser, role: "admin" },
      accessToken: "token",
    });
    server.use(
      http.get(`${API}/v1/admin/listings`, () =>
        ok({
          listings: [makeListing({ moderationStatus: "PENDING" })],
          pagination: pagination(1, 20, 1),
        }),
      ),
      http.patch(`${API}/v1/admin/listings/101/moderation`, async ({ request }) => {
        const body = await request.json();
        expect(body).toEqual({ action: "APPROVE", reason: null });
        return ok({ listing: makeListing({ moderationStatus: "APPROVED" }) });
      }),
    );

    renderInShell(
      <AdminShell>
        <AdminListingsScreen />
      </AdminShell>,
    );
    expect(await screen.findByText("Sunny Private Room in Andheri West")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^approve$/i }));
    await user.click(await screen.findByRole("button", { name: /confirm approve/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
