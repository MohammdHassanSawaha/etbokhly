import type { Prisma } from "../../generated/prisma/client.js";
import type { Actor } from "../../utils/http.js";
import AppError from "../../utils/appError.js";
import * as repo from "./meal.repository.js";
import type { Filters } from "./meal.schema.js";

export function decorate<T extends { _count: { likes: number }; likes?: unknown[] }>({
  _count,
  likes,
  ...meal
}: T) {
  return { ...meal, likesCount: _count.likes, likedByMe: Boolean(likes?.length) };
}

export async function menu({ page, q, tag }: Filters, viewer?: string, chefId?: string) {
  const where: Prisma.MealWhereInput = {};
  if (q)
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { content: { contains: q, mode: "insensitive" } },
    ];
  if (tag) where.tags = { some: { tag: { name: tag } } };
  if (chefId) where.user_id = chefId;
  const result = await repo.menu(where, page, viewer);
  return { ...result, data: result.data.map(decorate) };
}

export async function details(id: string, viewer?: Actor) {
  const meal = await repo.details(id, viewer?.id);
  if (
    meal.mealRequestStatus !== "APPROVED" &&
    viewer?.id !== meal.user.id &&
    viewer?.role !== "ADMIN"
  )
    throw new AppError("Meal not found!", 404);
  return decorate(meal);
}

export { tags } from "./meal.repository.js";
