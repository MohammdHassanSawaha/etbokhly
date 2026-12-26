import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { bounds, list, type Page } from "../../utils/pagination.js";
import AppError from "../../utils/appError.js";

export const author = { id: true, full_name: true, profile_image: true } as const;
export const contact = { ...author, phone: true, email: true } as const;

export const card = (viewer?: string) =>
  ({
    id: true,
    title: true,
    photo: true,
    price: true,
    content: true,
    createdAt: true,
    updatedAt: true,
    user: { select: author },
    tags: { select: { tag: true } },
    _count: { select: { likes: true } },
    likes: viewer ? { where: { user_id: viewer }, select: { meal_id: true }, take: 1 } : false,
  }) as const;

export const published = { mealRequestStatus: "APPROVED" } as const;

export const menu = (where: Prisma.MealWhereInput, page: Page, viewer?: string) =>
  list(
    page,
    prisma.meal.findMany({
      where: { ...where, ...published },
      select: { ...card(viewer), mealRequestStatus: true, mealRequestRejectReason: true },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...bounds(page),
    }),
    () => prisma.meal.count({ where: { ...where, ...published } }),
  );

export const details = (id: string, viewer?: string) =>
  prisma.meal.findUniqueOrThrow({
    where: { id },
    select: {
      ...card(viewer),
      mealRequestStatus: true,
      mealRequestRejectReason: true,
      user: { select: { ...contact, location: true } },
    },
  });

export const tags = () =>
  prisma.tag.findMany({
    where: { meals: { some: { meal: published } } },
    orderBy: { name: "asc" },
  });

export const clearedDraft = {
  pendingTitle: null,
  pendingContent: null,
  pendingPhoto: null,
  pendingPrice: null,
  pendingTagIds: Prisma.DbNull,
} as const;

export const reviewed = { tags: { include: { tag: true } }, user: { select: contact } } as const;

export async function checkTags(tx: Prisma.TransactionClient, ids: string[]) {
  if (ids.length && (await tx.tag.count({ where: { id: { in: ids } } })) !== ids.length)
    throw new AppError("One or more tags no longer exist.", 400);
}

export async function replaceTags(tx: Prisma.TransactionClient, id: string, ids: string[]) {
  await checkTags(tx, ids);
  await tx.mealTag.deleteMany({ where: { meal_id: id } });
  if (ids.length)
    await tx.mealTag.createMany({ data: ids.map((tag_id) => ({ meal_id: id, tag_id })) });
}
