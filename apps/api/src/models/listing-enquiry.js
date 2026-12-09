"use strict";
const { DataTypes, Model } = require("sequelize");

class ListingEnquiry extends Model {
  static initModel(sequelize) {
    ListingEnquiry.init(
      {
        id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
        publicId: { type: DataTypes.CHAR(36), allowNull: false, defaultValue: DataTypes.UUIDV4, unique: true },
        listingId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        enquirerUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        ownerUserId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        message: { type: DataTypes.TEXT, allowNull: false },
        matchConversationId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        status: { type: DataTypes.ENUM("OPEN", "CLOSED"), allowNull: false, defaultValue: "OPEN" },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: "listing_enquiries", modelName: "ListingEnquiry" },
    );
  }
}

exports.ListingEnquiry = ListingEnquiry;
