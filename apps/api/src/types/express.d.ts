declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth. Always derived from the verified access token — never from client input. */
      auth?: { userId: number; publicId: string };
    }
  }
}

export {};
