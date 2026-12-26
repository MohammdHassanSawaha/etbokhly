import { prisma } from "../../lib/prisma.js";
import { list, bounds, type Page } from "../../utils/pagination.js";
import { author } from "../meal/meal.repository.js";

export const add = (followerId: string, followingId: string) =>
  prisma.follow.createMany({ data: [{ followerId, followingId }], skipDuplicates: true });

export const remove = (followerId: string, followingId: string) =>
  prisma.follow.delete({ where: { followerId_followingId: { followerId, followingId } } });

export const count = (followingId: string) => prisma.follow.count({ where: { followingId } });

export function connections(id: string, page: Page, followers: boolean, viewer?: string) {
  const where = followers ? { followingId: id } : { followerId: id };
  const select = {
    ...author,
    bio: true,
    location: true,
    role: true,
    createdAt: true,
    _count: { select: { following: true, followers: true } },
    followers: viewer
      ? { where: { followerId: viewer }, select: { followerId: true }, take: 1 }
      : false,
  } as const;
  const query = { where, ...bounds(page), orderBy: { createdAt: "desc" } } as const;
  const rows = followers
    ? prisma.follow
        .findMany({ ...query, select: { follower: { select } } })
        .then((rows) => rows.map((row) => row.follower))
    : prisma.follow
        .findMany({ ...query, select: { following: { select } } })
        .then((rows) => rows.map((row) => row.following));
  return list(page, rows, () => prisma.follow.count({ where }));
}
