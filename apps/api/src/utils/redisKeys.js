"use strict";
const { env } = require("../config/env.js");

function prefixKey(key) {
  const prefix = env.REDIS_KEY_PREFIX || "roomiematch:";
  return `${prefix}${key}`;
}

function membershipActivePlansKey() {
  return prefixKey("membership:plans:active");
}

module.exports = {
  prefixKey,
  membershipActivePlansKey,
};
