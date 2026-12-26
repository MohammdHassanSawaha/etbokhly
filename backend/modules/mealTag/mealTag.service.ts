import AppError from "../../utils/appError.js";
import type { Actor } from "../../utils/http.js";
import { tagIds } from "../tag/tag.schema.js";
import * as repo from "./mealTag.repository.js";

export async function read(actor: Actor, mealId: string) {
  const meal = await repo.load(mealId);
  if (meal.mealRequestStatus !== "APPROVED" && actor.id !== meal.user_id && actor.role !== "ADMIN")
    throw new AppError("Meal not found.", 404);
  return meal.tags.map((row) => row.tag);
}

export async function change(actor: Actor, mealId: string, tagId: string, add: boolean) {
  const meal = await repo.load(mealId);
  if (actor.role !== "ADMIN") {
    if (actor.role !== "CHEF" || actor.id !== meal.user_id)
      throw new AppError("Only the owner or an admin may change tags.", 403);
    if (meal.mealRequestStatus === "APPROVED")
      throw new AppError("Submit a meal edit with tagIds for approval.", 409);
  }
  if (add) tagIds.parse([...meal.tags.map(({ tag }) => tag.id), tagId]);
  return repo.change(mealId, tagId, meal.updatedAt, add);
}
