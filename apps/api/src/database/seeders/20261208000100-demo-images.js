"use strict";
const { Op } = require("sequelize");
const {
  PropertyListing,
  PropertyListingImage,
  User,
  UserProfile,
  sequelize,
} = require("../../models/index.js");

const AVATAR_BY_EMAIL = {
  "aanya.demo@example.com": "/demo/avatar-aanya.svg",
  "rohan.demo@example.com": "/demo/avatar-rohan.svg",
  "sana.demo@example.com": "/demo/avatar-sana.svg",
  "kabir.demo@example.com": "/demo/avatar-kabir.svg",
  "priya.demo@example.com": "/demo/avatar-priya.svg",
  "arjun.demo@example.com": "/demo/avatar-arjun.svg",
};

const LISTING_IMAGES = [
  { titleMatch: "Quiet Private Room in 2BHK near Hiranandani Estate, Thane", urls: ["/demo/room-1.svg", "/demo/room-3.svg"] },
  { titleMatch: "Furnished Master Room in Lake-View 3BHK, Powai", urls: ["/demo/room-2.svg", "/demo/room-4.svg"] },
  { titleMatch: "Cozy Flatshare Room near Andheri West Metro", urls: ["/demo/room-3.svg", "/demo/room-1.svg"] },
  { titleMatch: "Sunlit Vegetarian-Friendly Room in Bandra West", urls: ["/demo/room-4.svg", "/demo/room-2.svg"] },
  { titleMatch: "Shared Twin Room near Vashi Station, Navi Mumbai", urls: ["/demo/room-5.svg", "/demo/room-3.svg"] },
];

exports.demoImagesSeeder = {
  async up() {
    await sequelize.transaction(async (transaction) => {
      const demoUsers = await User.findAll({
        where: { email: { [Op.in]: Object.keys(AVATAR_BY_EMAIL) } },
        attributes: ["id", "email"],
        transaction,
      });

      for (const user of demoUsers) {
        const avatar = AVATAR_BY_EMAIL[user.email];
        if (!avatar) continue;
        await UserProfile.update(
          { profileImage: avatar },
          { where: { userId: user.id, profileImage: null }, transaction },
        );
      }

      for (const item of LISTING_IMAGES) {
        const listing = await PropertyListing.findOne({
          where: { title: item.titleMatch },
          attributes: ["id"],
          transaction,
        });
        if (!listing) continue;

        const existingCount = await PropertyListingImage.count({
          where: { listingId: listing.id },
          transaction,
        });
        if (existingCount > 0) continue;

        await PropertyListingImage.bulkCreate(
          item.urls.map((imageUrl, idx) => ({
            listingId: listing.id,
            imageUrl,
            storageKey: imageUrl.replace(/^\//, ""),
            displayOrder: idx,
          })),
          { transaction },
        );
      }
    });
  },

  async down() {
    await PropertyListingImage.destroy({
      where: { imageUrl: { [Op.like]: "/demo/%" } },
    });
    await UserProfile.update(
      { profileImage: null },
      { where: { profileImage: { [Op.like]: "/demo/%" } } },
    );
  },
};
