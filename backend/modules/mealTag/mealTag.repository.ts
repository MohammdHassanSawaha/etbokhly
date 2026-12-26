import { prisma } from "../../lib/prisma.js";

export const load = (id: string) =>
  prisma.meal.findUniqueOrThrow({
    where: { id },
    select: {
      user_id: true,
      mealRequestStatus: true,
      updatedAt: true,
      tags: { select: { tag: true } },
    },
  });

export const change = (meal_id: string, tag_id: string, updatedAt: Date, add: boolean) =>
  prisma.$transaction(async (tx) => {
    await tx.meal.update({ where: { id: meal_id, updatedAt }, data: { updatedAt: new Date() } });
    if (add)
      return tx.mealTag.create({ data: { meal_id, tag_id }, include: { tag: true, meal: true } });
    await tx.mealTag.delete({ where: { meal_id_tag_id: { meal_id, tag_id } } });
  });
