import { clearedDraft } from "../meal/meal.repository.js";
import { menu } from "../meal/meal.service.js";
import { stats } from "../rating/rating.service.js";
import type { MealEdit } from "../meal/meal.schema.js";
import type { Page } from "../../utils/pagination.js";
import { defined } from "../../utils/schema.js";
import AppError from "../../utils/appError.js";
import * as repo from "./chef.repository.js";

export { create, mine } from "./chef.repository.js";

async function owned(id: string, userId: string) {
  const meal = await repo.own(id);
  if (meal.user_id !== userId) throw new AppError("This meal belongs to another chef.", 403);
  return meal;
}

export async function update(id: string, userId: string, { tagIds, ...fields }: MealEdit) {
  const meal = await owned(id, userId);
  const draft = meal.mealRequestStatus === "APPROVED";
  const data = draft
    ? {
        ...defined({
          pendingTitle: fields.title,
          pendingPhoto: fields.photo,
          pendingPrice: fields.price,
          pendingContent: fields.content,
          pendingTagIds: tagIds,
        }),
        editRequestStatus: "PENDING" as const,
        editRequestRejectReason: null,
      }
    : {
        ...defined(fields),
        ...clearedDraft,
        mealRequestStatus: "PENDING" as const,
        mealRequestRejectReason: null,
        editRequestStatus: null,
        editRequestRejectReason: null,
      };
  return repo.save(id, userId, meal.updatedAt, data, tagIds, draft);
}

export async function remove(id: string, userId: string) {
  await owned(id, userId);
  return repo.remove(id, userId);
}

export async function profile(id: string, page: Page, viewer?: string) {
  const { _count, followers, ratingsReceived, ...chef } = await repo.profile(id, viewer);
  const [{ data: meals, ...meta }, rating] = await Promise.all([
    menu({ page }, viewer, id),
    stats(id),
  ]);
  return {
    data: {
      ...chef,
      followingCount: _count.following,
      followersCount: _count.followers,
      isFollowing: Boolean(followers?.length),
      myRating: ratingsReceived?.[0]?.score ?? null,
      ...rating,
    },
    meals,
    ...meta,
  };
}
