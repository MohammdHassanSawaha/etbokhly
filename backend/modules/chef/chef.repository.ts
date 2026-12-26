import { prisma } from "../../lib/prisma.js";
import { bounds, list, type Page } from "../../utils/pagination.js";
import { checkTags, replaceTags, reviewed, contact } from "../meal/meal.repository.js";
import type { MealInput } from "../meal/meal.schema.js";
import type { Prisma } from "../../generated/prisma/client.js";
import AppError from "../../utils/appError.js";

export function create(user_id: string, { tagIds = [], ...data }: MealInput) {
  return prisma.$transaction(async (tx) => {
    await checkTags(tx, tagIds);
    return tx.meal.create({
      data: {
        ...data,
        user_id,
        mealRequestStatus: "PENDING",
        tags: { create: tagIds.map((tag_id) => ({ tag_id })) },
      },
      include: reviewed,
    });
  });
}

export const own = (id: string) =>
  prisma.meal.findUniqueOrThrow({
    where: { id },
    select: { user_id: true, mealRequestStatus: true, updatedAt: true },
  });

export async function save(
  id: string,
  user_id: string,
  updatedAt: Date,
  data: Prisma.MealUpdateInput,
  tags?: string[],
  draft = false,
) {
  return prisma.$transaction(async (tx) => {
    await tx.meal.update({ where: { id, user_id, updatedAt }, data });
    if (tags) {
      if (draft) await checkTags(tx, tags);
      else await replaceTags(tx, id, tags);
    }
    return tx.meal.findUniqueOrThrow({ where: { id }, include: reviewed });
  });
}

export async function remove(id: string, user_id: string) {
  return prisma.$transaction(async (tx) => {
    if (await tx.orderItem.count({ where: { mealId: id } }))
      throw new AppError("Cannot delete a meal referenced by a cart or order.", 409);
    return tx.meal.delete({ where: { id, user_id, orderItems: { none: {} } } });
  });
}

export const mine = (user_id: string, page: Page) =>
  list(
    page,
    prisma.meal.findMany({
      where: { user_id },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: { tags: { select: { tag: true } } },
      ...bounds(page),
    }),
    () => prisma.meal.count({ where: { user_id } }),
  );

export const profile = (id: string, viewer?: string) =>
  prisma.user.findUniqueOrThrow({
    where: { id, role: "CHEF" },
    select: {
      ...contact,
      bio: true,
      location: true,
      role: true,
      createdAt: true,
      _count: { select: { following: true, followers: true } },
      followers: viewer
        ? { where: { followerId: viewer }, select: { followerId: true }, take: 1 }
        : false,
      ratingsReceived: viewer
        ? { where: { raterId: viewer }, select: { score: true }, take: 1 }
        : false,
    },
  });
