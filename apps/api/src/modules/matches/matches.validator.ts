import { z } from "zod";

import { paginationQuery } from "../../utils/pagination.js";

/** Matches are addressed by their public UUID, never the internal numeric id. */
export const matchIdParams = z.object({ matchId: z.uuid("Invalid match id") });

export const listMatchesQuery = z.object({
  ...paginationQuery,
  /** `active` (default) or `all` (active + unmatched). Blocked matches are never listed. */
  status: z.enum(["active", "all"]).default("active"),
});

export type ListMatchesQuery = z.infer<typeof listMatchesQuery>;
