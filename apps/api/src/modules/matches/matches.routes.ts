import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./matches.controller.js";
import { listMatchesQuery, matchIdParams } from "./matches.validator.js";

export const matchesRouter = Router();

matchesRouter.use(requireAuth);

matchesRouter.get("/", validate({ query: listMatchesQuery }), controller.listMatches);
matchesRouter.get("/:matchId", validate({ params: matchIdParams }), controller.getMatch);
matchesRouter.delete("/:matchId", validate({ params: matchIdParams }), controller.deleteMatch);
