import { z } from "zod";

/** A user's public id (UUID). Internal numeric ids are never accepted from clients. */
export const publicUserId = z.uuid("Invalid user id");

export const userIdParams = z.object({ userId: publicUserId });
