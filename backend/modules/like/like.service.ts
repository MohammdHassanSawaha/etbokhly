import AppError from "../../utils/appError.js";
import type { Page } from "../../utils/pagination.js";
import { decorate } from "../meal/meal.service.js";
import * as repo from "./like.repository.js";

export async function like(id: string, mealId: string, liked: boolean) {
  if (liked) {
    await repo.available(mealId);
    if (!(await repo.add(id, mealId)).count)
      throw new AppError("You already liked this meal!", 400);
  } else await repo.remove(id, mealId);
  return { liked, likesCount: await repo.count(mealId) };
}

export async function mine(id: string, page: Page) {
  const { data, ...meta } = await repo.mine(id, page);
  return { ...meta, data: data.map(({ meal }) => ({ ...decorate(meal), likedByMe: true })) };
}
