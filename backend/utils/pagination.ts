import { z } from "zod";
import { positiveInt } from "./schema.js";

export const pagination = z
  .object({ page: positiveInt.optional(), limit: positiveInt.optional() })
  .transform(({ page, limit }) => {
    if (page === undefined && limit === undefined) return null;
    const size = limit ?? 20;
    return { page: page ?? 1, limit: size, skip: ((page ?? 1) - 1) * size };
  })
  .refine((value) => !value || value.skip <= 2147483647, "Pagination offset is too large");

export type Page = z.output<typeof pagination>;

export function bounds(page: Page): { skip?: number; take?: number } {
  return page ? { skip: page.skip, take: page.limit } : {};
}

export async function list<T>(
  page: Page,
  rows: PromiseLike<T[]>,
  count: () => PromiseLike<number>,
) {
  if (!page) return { data: await rows };
  const [data, total] = await Promise.all([rows, count()]);
  return {
    data,
    meta: { page: page.page, limit: page.limit, total, totalPages: Math.ceil(total / page.limit) },
  };
}
