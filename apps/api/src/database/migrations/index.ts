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
import { migration as m2100 } from "./20261203000100-create-conversations.js";
import { migration as m2200 } from "./20261203000200-create-messages.js";
import { migration as m2300 } from "./20261203000300-create-conversation-user-settings.js";
import { migration as m2400 } from "./20261203000400-create-user-notifications.js";
import { migration as m2500 } from "./20261203000500-create-user-reports.js";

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
  { name: "20261203000100-create-conversations", ...m2100 },
  { name: "20261203000200-create-messages", ...m2200 },
  { name: "20261203000300-create-conversation-user-settings", ...m2300 },
  { name: "20261203000400-create-user-notifications", ...m2400 },
  { name: "20261203000500-create-user-reports", ...m2500 },
];
