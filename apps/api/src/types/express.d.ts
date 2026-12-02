declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth. Always derived from the verified access token — never from client input. */
      auth?: { userId: number; publicId: string };
      /** Parsed query string, set by validate({ query }). Express 5's req.query is read-only. */
      validatedQuery?: unknown;
    }
  }
}

export {};
