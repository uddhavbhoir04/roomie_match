import type { Migration } from "./types.js";
import { migration as m0100 } from "./20261201000100-create-users.js";
import { migration as m0200 } from "./20261201000200-create-user-profiles.js";
import { migration as m0300 } from "./20261201000300-create-user-locations.js";
import { migration as m0400 } from "./20261201000400-create-lifestyle-profiles.js";
import { migration as m0500 } from "./20261201000500-create-lifestyle-preferences.js";
import { migration as m0600 } from "./20261201000600-create-refresh-tokens.js";
import { migration as m1100 } from "./20261202000100-create-user-likes.js";
import { migration as m1200 } from "./20261202000200-create-matches.js";
import { migration as m1300 } from "./20261202000300-create-user-saved-profiles.js";
import { migration as m1400 } from "./20261202000400-create-user-blocks-and-profile-views.js";

/**
 * Ordered registry of migrations. Append new entries; never edit or reorder applied ones.
 * An explicit list (instead of a glob) works identically under tsx and compiled dist/.
 */
export const migrations: Array<{ name: string } & Migration> = [
  { name: "20261201000100-create-users", ...m0100 },
  { name: "20261201000200-create-user-profiles", ...m0200 },
  { name: "20261201000300-create-user-locations", ...m0300 },
  { name: "20261201000400-create-lifestyle-profiles", ...m0400 },
  { name: "20261201000500-create-lifestyle-preferences", ...m0500 },
  { name: "20261201000600-create-refresh-tokens", ...m0600 },
  { name: "20261202000100-create-user-likes", ...m1100 },
  { name: "20261202000200-create-matches", ...m1200 },
  { name: "20261202000300-create-user-saved-profiles", ...m1300 },
  { name: "20261202000400-create-user-blocks-and-profile-views", ...m1400 },
];
