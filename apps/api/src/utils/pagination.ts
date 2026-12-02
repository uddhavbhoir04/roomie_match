import { z } from "zod";

export const MAX_PAGE_LIMIT = 50;

/** Shared `page` / `limit` query fields (offset pagination). */
export const paginationQuery = {
  page: z.coerce.number().int().min(1, "page must be at least 1").max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT, `limit must be at most ${MAX_PAGE_LIMIT}`).default(10),
};

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const buildPagination = (page: number, limit: number, total: number): Pagination => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

export const offsetOf = (page: number, limit: number) => (page - 1) * limit;
