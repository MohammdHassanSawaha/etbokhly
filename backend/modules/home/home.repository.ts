import { prisma } from "../../lib/prisma.js";
import { card, published, author } from "../meal/meal.repository.js";

export const latest = (viewer?: string) =>
  prisma.meal.findMany({
    where: published,
    take: 6,
    orderBy: { createdAt: "desc" },
    select: card(viewer),
  });

export const chefs = () =>
  prisma.user.findMany({
    where: { role: "CHEF" },
    take: 4,
    orderBy: { createdAt: "asc" },
    select: { ...author, bio: true, location: true, createdAt: true },
  });
