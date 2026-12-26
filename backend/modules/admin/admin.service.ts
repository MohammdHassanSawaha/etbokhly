import AppError from "../../utils/appError.js";
import { clearedDraft } from "../meal/meal.repository.js";
import { tagIds } from "../tag/tag.schema.js";
import * as repo from "./admin.repository.js";

export { chefs, meals } from "./admin.repository.js";

export function decideChef(id: string, reason?: string) {
  return repo.decideChef(
    id,
    reason
      ? { chefRequestStatus: "REJECTED", chefRequestRejectReason: reason }
      : { role: "CHEF", chefRequestStatus: "APPROVED", chefRequestRejectReason: null },
  );
}

export async function decideMeal(id: string, reason?: string) {
  const meal = await repo.meal(id);
  const edit =
    (meal.mealRequestStatus === "APPROVED" && meal.editRequestStatus === "PENDING") ||
    (meal.mealRequestStatus === "PENDING" &&
      [
        meal.pendingTitle,
        meal.pendingPrice,
        meal.pendingPhoto,
        meal.pendingContent,
        meal.pendingTagIds,
      ].some((v) => v !== null));
  if (!edit && meal.mealRequestStatus !== "PENDING")
    throw new AppError("No pending meal request.", 400);
  const apply = edit && !reason;
  const tags = apply && meal.pendingTagIds !== null ? tagIds.parse(meal.pendingTagIds) : undefined;
  return repo.decideMeal(
    id,
    meal.updatedAt,
    {
      ...clearedDraft,
      mealRequestStatus: !edit && reason ? "REJECTED" : "APPROVED",
      mealRequestRejectReason: edit ? null : (reason ?? null),
      editRequestStatus: edit ? (reason ? "REJECTED" : "APPROVED") : null,
      editRequestRejectReason: edit ? (reason ?? null) : null,
      ...(apply
        ? {
            title: meal.pendingTitle ?? meal.title,
            price: meal.pendingPrice ?? meal.price,
            photo: meal.pendingPhoto ?? meal.photo,
            content: meal.pendingContent ?? meal.content,
          }
        : {}),
    },
    tags,
  );
}
