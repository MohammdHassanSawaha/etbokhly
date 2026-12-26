import AppError from "../../utils/appError.js";
import type { Page } from "../../utils/pagination.js";
import { findChef } from "../user/user.repository.js";
import * as repo from "./follow.repository.js";

export async function follow(id: string, chefId: string, followed: boolean) {
  if (followed) {
    if (id === chefId) throw new AppError("You cannot follow yourself!", 400);
    await findChef(chefId);
    if (!(await repo.add(id, chefId)).count)
      throw new AppError("You already follow this chef!", 400);
  } else await repo.remove(id, chefId);
  return { followed, followersCount: await repo.count(chefId) };
}

export async function connections(
  id: string,
  page: Page,
  mode: "mine" | "followers" | "following",
  viewer?: string,
) {
  if (mode !== "mine") await findChef(id);
  const { data, ...meta } = await repo.connections(id, page, mode === "followers", viewer);
  return {
    ...meta,
    data: data.map(({ _count, followers, ...user }) => ({
      ...user,
      followingCount: _count.following,
      followersCount: _count.followers,
      isFollowing: mode === "mine" || Boolean(followers?.length),
      isViewer: viewer === user.id,
    })),
  };
}
