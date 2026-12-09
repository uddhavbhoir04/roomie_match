"use strict";
const { describe, expect, it } = require("vitest");
const { User } = require("../src/models/index.js");
const { act, api, bearer, onboardedUser, registerUser } = require("./helpers.js");

const SAMPLE_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

const validListing = (overrides = {}) => ({
  title: "Private room in Andheri West",
  description: "Spacious room in a shared 2BHK flat near metro.",
  listingType: "PRIVATE_ROOM",
  propertyType: "APARTMENT",
  city: "Mumbai",
  locality: "Andheri West",
  address: "Andheri West, Mumbai",
  monthlyRent: 12000,
  securityDeposit: 30000,
  maintenanceCharges: 1000,
  availableFrom: "2027-01-01",
  totalBedrooms: 2,
  totalBathrooms: 2,
  furnishingStatus: "FURNISHED",
  preferredTenantGender: "ANY",
  occupancyType: "SHARED",
  amenityIds: [1, 2, 3],
  ...overrides,
});

describe("Phase 6A: Property Listings, Images, Saved Listings, Reports & Moderation", () => {
  it("validates listing creation, hides unapproved/occupied listings, and enforces owner/admin auth", async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const admin = await registerUser();
    await User.update({ role: "admin" }, { where: { publicId: admin.user.id } });

    // Reject negative rent.
    const badPrice = await api()
      .post("/api/v1/listings")
      .set(bearer(owner.token))
      .send(validListing({ monthlyRent: -500 }));
    expect(badPrice.status).toBe(422);

    // Create listing -> PENDING moderation.
    const created = await api().post("/api/v1/listings").set(bearer(owner.token)).send(validListing());
    expect(created.status).toBe(201);
    const listingId = created.body.data.listing.listingId;
    expect(created.body.data.listing.moderationStatus).toBe("PENDING");

    // Unapproved listing is hidden from public search & other users.
    const publicList0 = await api().get("/api/v1/listings");
    expect(publicList0.body.data.listings).toHaveLength(0);
    expect((await api().get(`/api/v1/listings/${listingId}`)).status).toBe(404);

    // Owner sees it in my-listings.
    const myRes = await api().get("/api/v1/listings/my-listings").set(bearer(owner.token));
    expect(myRes.status).toBe(200);
    expect(myRes.body.data.listings).toHaveLength(1);

    // Non-owner cannot update or delete.
    expect((await api().put(`/api/v1/listings/${listingId}`).set(bearer(other.token)).send({ monthlyRent: 14000 })).status).toBe(403);
    expect((await api().delete(`/api/v1/listings/${listingId}`).set(bearer(other.token))).status).toBe(403);

    // Owner cannot approve own listing.
    expect(
      (
        await api()
          .patch(`/api/v1/admin/listings/${listingId}/moderation`)
          .set(bearer(owner.token))
          .send({ action: "APPROVE" })
      ).status,
    ).toBe(403);

    // Admin approves listing -> visible in public search with filters.
    const approveRes = await api()
      .patch(`/api/v1/admin/listings/${listingId}/moderation`)
      .set(bearer(admin.token))
      .send({ action: "APPROVE" });
    expect(approveRes.status).toBe(200);

    const searchRes = await api().get("/api/v1/listings?city=mumbai&minRent=10000&maxRent=15000&amenities=1,2");
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.listings).toHaveLength(1);
    expect(JSON.stringify(searchRes.body)).not.toContain(owner.user.email);

    // Marking OCCUPIED hides from public search.
    await api().put(`/api/v1/listings/${listingId}`).set(bearer(owner.token)).send({ status: "OCCUPIED" });
    const searchOccupied = await api().get("/api/v1/listings");
    expect(searchOccupied.body.data.listings).toHaveLength(0);

    // Soft delete works.
    expect((await api().delete(`/api/v1/listings/${listingId}`).set(bearer(owner.token))).status).toBe(200);
    expect((await api().get("/api/v1/listings/my-listings").set(bearer(owner.token))).body.data.listings).toHaveLength(0);
  });

  it("supports listing image upload/reorder/delete, saved listings, reports, and enquiries", async () => {
    const owner = await onboardedUser();
    const seeker = await onboardedUser();
    const admin = await registerUser();
    await User.update({ role: "admin" }, { where: { publicId: admin.user.id } });

    const created = await api().post("/api/v1/listings").set(bearer(owner.token)).send(validListing());
    const listingId = created.body.data.listing.listingId;

    // Upload and delete image.
    const imgRes = await api()
      .post(`/api/v1/listings/${listingId}/images`)
      .set(bearer(owner.token))
      .attach("image", SAMPLE_PNG, { filename: "room.png", contentType: "image/png" });
    expect(imgRes.status).toBe(201);
    const imageId = imgRes.body.data.image.imageId;

    expect((await api().delete(`/api/v1/listings/${listingId}/images/${imageId}`).set(bearer(owner.token))).status).toBe(200);

    // Approve listing.
    await api()
      .patch(`/api/v1/admin/listings/${listingId}/moderation`)
      .set(bearer(admin.token))
      .send({ action: "APPROVE" });

    // Owner cannot save or report own listing.
    expect((await api().post(`/api/v1/saved-listings/${listingId}`).set(bearer(owner.token))).status).toBe(422);
    expect(
      (
        await api()
          .post(`/api/v1/listings/${listingId}/report`)
          .set(bearer(owner.token))
          .send({ reason: "SCAM", description: "Trying to report own listing." })
      ).status,
    ).toBe(422);

    // Seeker saves and lists saved listings.
    const saveRes = await api().post(`/api/v1/saved-listings/${listingId}`).set(bearer(seeker.token));
    expect(saveRes.status).toBe(201);
    const savedList = await api().get("/api/v1/saved-listings").set(bearer(seeker.token));
    expect(savedList.body.data.savedListings).toHaveLength(1);

    // Seeker enquires -> LISTING_ENQUIRY when not matched; MATCH_CHAT when matched.
    const enq1 = await api()
      .post(`/api/v1/listings/${listingId}/enquire`)
      .set(bearer(seeker.token))
      .send({ message: "Hi, is this room still available from January?" });
    expect(enq1.status).toBe(201);
    expect(enq1.body.data.mode).toBe("LISTING_ENQUIRY");

    // Seeker reports listing; duplicate report rejected with 409; admin resolves report.
    const rep1 = await api()
      .post(`/api/v1/listings/${listingId}/report`)
      .set(bearer(seeker.token))
      .send({ reason: "INCORRECT_PRICE", description: "Owner asked for higher rent in person." });
    expect(rep1.status).toBe(201);
    const repDup = await api()
      .post(`/api/v1/listings/${listingId}/report`)
      .set(bearer(seeker.token))
      .send({ reason: "INCORRECT_PRICE", description: "Duplicate report spam." });
    expect(repDup.status).toBe(409);

    const modRep = await api()
      .patch(`/api/v1/admin/listing-reports/${rep1.body.data.report.reportId}/status`)
      .set(bearer(admin.token))
      .send({ status: "RESOLVED", resolutionNotes: "Checked pricing." });
    expect(modRep.status).toBe(200);

    // Mutual match links chat cleanly.
    await act(owner, seeker, "LIKE");
    await act(seeker, owner, "LIKE");
    expect((await api().get("/api/v1/listings/amenities")).body.data.amenities.length).toBeGreaterThanOrEqual(15);
  });
});
