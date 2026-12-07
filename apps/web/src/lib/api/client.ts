import type { ZodType } from "zod";

import { sessionSchema, type Session } from "@/schemas/api";
import { useAuthStore } from "@/store/auth-store";

import { ApiError, type FieldError } from "./errors";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api").replace(/\/$/, "");

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions<T> {
  method?: Method;
  body?: unknown;
  /** Validates `data` from the success envelope. */
  schema?: ZodType<T>;
  /** Attach the in-memory access token (default true). */
  auth?: boolean;
  /** Internal: whether a 401 AUTH_TOKEN_EXPIRED may trigger one refresh + retry. */
  retryOnExpired?: boolean;
  signal?: AbortSignal;
}

interface Envelope {
  success?: boolean;
  message?: string;
  data?: unknown;
  errors?: FieldError[];
  code?: string;
  requestId?: string;
}

export interface ApiResult<T> {
  data: T;
  message: string;
}

async function send(path: string, options: RequestOptions<unknown>): Promise<{ res: Response; body: Envelope }> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const token = useAuthStore.getState().accessToken;
  if (options.auth !== false && token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      credentials: "include", // refresh-token cookie
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "NETWORK_ERROR", "Network request failed");
  }

  let body: Envelope;
  try {
    body = (await res.json()) as Envelope;
  } catch {
    // Proxy errors (e.g. backend down behind the Next.js rewrite) return non-JSON.
    throw new ApiError(res.status, res.status >= 500 ? "SERVICE_UNAVAILABLE" : "INVALID_RESPONSE", "Unexpected response from server");
  }
  return { res, body };
}

/** The single entry point for talking to the RoomieMatch API. */
export async function apiRequest<T = null>(path: string, options: RequestOptions<T> = {}): Promise<ApiResult<T>> {
  const { res, body } = await send(path, options as RequestOptions<unknown>);

  if (!res.ok || body.success !== true) {
    const error = new ApiError(
      res.status,
      body.code ?? (res.status >= 500 ? "INTERNAL_ERROR" : "UNKNOWN_ERROR"),
      body.message ?? "Request failed",
      Array.isArray(body.errors) ? body.errors : [],
      body.requestId,
    );

    if (res.status === 401 && options.auth !== false) {
      if (error.code === "AUTH_TOKEN_EXPIRED" && options.retryOnExpired !== false) {
        const session = await refreshSession();
        if (session) return apiRequest(path, { ...options, retryOnExpired: false });
      }
      // Token missing/invalid and no way to refresh: the session is over.
      useAuthStore.getState().clear();
    }
    throw error;
  }

  if (options.schema) {
    const parsed = options.schema.safeParse(body.data);
    if (!parsed.success) {
      if (process.env.NODE_ENV !== "production") {
        // Shape only — never log payload values (may contain tokens or personal data).
        console.error(`API contract mismatch for ${path}:`, parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
      }
      throw new ApiError(res.status, "CONTRACT_ERROR", "Unexpected response shape", [], body.requestId);
    }
    return { data: parsed.data, message: body.message ?? "" };
  }
  return { data: (body.data ?? null) as T, message: body.message ?? "" };
}

/* ------------------------------------------------------------------ */
/* Session refresh                                                     */
/* ------------------------------------------------------------------ */

let inflightRefresh: Promise<Session | null> | null = null;

/**
 * Exchanges the httpOnly refresh cookie for a new access token.
 * Single-flight within a tab and serialised across tabs (Web Locks): refresh tokens rotate,
 * and presenting the same cookie twice would trip the backend's reuse detection and end the session.
 * Resolves to null when there is no valid session; rejects on network errors.
 */
export function refreshSession(): Promise<Session | null> {
  inflightRefresh ??= withRefreshLock(doRefresh).finally(() => {
    inflightRefresh = null;
  });
  return inflightRefresh;
}

async function doRefresh(): Promise<Session | null> {
  try {
    const { data } = await apiRequest("/v1/auth/refresh", { method: "POST", auth: false, schema: sessionSchema });
    useAuthStore.getState().setSession(data);
    return data;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      useAuthStore.getState().clear();
      return null;
    }
    throw error;
  }
}

function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request("roomiematch-session-refresh", fn) as Promise<T>;
  }
  return fn();
}

/** Test-only: reset module state between tests. */
export function __resetRefreshForTests() {
  inflightRefresh = null;
}
