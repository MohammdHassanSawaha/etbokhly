import { prisma } from "../../lib/prisma.js";
import { list, bounds, type Page } from "../../utils/pagination.js";
import { card, published } from "../meal/meal.repository.js";

export const available = (id: string) =>
  prisma.meal.findUniqueOrThrow({ where: { id, ...published }, select: { id: true } });

export const add = (user_id: string, meal_id: string) =>
  prisma.like.createMany({ data: [{ user_id, meal_id }], skipDuplicates: true });

export const remove = (user_id: string, meal_id: string) =>
  prisma.like.delete({ where: { user_id_meal_id: { user_id, meal_id } } });

export const count = (meal_id: string) => prisma.like.count({ where: { meal_id } });

export function mine(user_id: string, page: Page) {
  const where = { user_id, meal: published };
  return list(
    page,
    prisma.like.findMany({
      where,
      ...bounds(page),
      orderBy: [{ createdAt: "desc" }, { meal_id: "asc" }],
      select: { meal: { select: card() } },
    }),
    () => prisma.like.count({ where }),
  );
}
