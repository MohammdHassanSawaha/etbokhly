import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { bounds, list, type Page } from "../../utils/pagination.js";
import { reviewed, replaceTags } from "../meal/meal.repository.js";
import { safeFields } from "../user/user.repository.js";

const chefsWhere = { chefRequestStatus: { not: null } };
const mealsWhere = { mealRequestStatus: { not: null } };

export const chefs = (page: Page) =>
  list(
    page,
    prisma.user.findMany({
      where: chefsWhere,
      ...bounds(page),
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      select: { ...safeFields, profile: { select: { about_me: true } } },
    }),
    () => prisma.user.count({ where: chefsWhere }),
  );

export const meals = (page: Page) =>
  list(
    page,
    prisma.meal.findMany({
      where: mealsWhere,
      ...bounds(page),
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: reviewed,
    }),
    () => prisma.meal.count({ where: mealsWhere }),
  );

export const decideChef = (id: string, data: Prisma.UserUpdateInput) =>
  prisma.user.update({
    where: { id, role: "CUSTOMER", chefRequestStatus: "PENDING" },
    data,
    select: safeFields,
  });

export const meal = (id: string) => prisma.meal.findUniqueOrThrow({ where: { id } });

export function decideMeal(
  id: string,
  updatedAt: Date,
  data: Prisma.MealUpdateInput,
  tags?: string[],
) {
  return prisma.$transaction(async (tx) => {
    // Guard against approving a newer edit than the one we read.
    await tx.meal.update({ where: { id, updatedAt }, data });
    if (tags) await replaceTags(tx, id, tags);
    return tx.meal.findUniqueOrThrow({ where: { id }, include: reviewed });
  });
}
