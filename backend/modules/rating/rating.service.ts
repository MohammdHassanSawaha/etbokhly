import AppError from "../../utils/appError.js";
import { findChef } from "../user/user.repository.js";
import * as repo from "./rating.repository.js";

export async function stats(id: string) {
  const { _avg, _count } = await repo.aggregate(id);
  return { avgRating: Math.round((_avg.score ?? 0) * 10) / 10, ratingCount: _count };
}

export async function rate(userId: string, chefId: string, score?: number) {
  if (userId === chefId) throw new AppError("You cannot rate yourself!", 400);
  await findChef(chefId);
  if (!score) await repo.remove(userId, chefId);
  const rating = score ? await repo.set(userId, chefId, score) : null;
  return { rating, ...(await stats(chefId)) };
}
