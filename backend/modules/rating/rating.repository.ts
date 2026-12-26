import { prisma } from "../../lib/prisma.js";

export const aggregate = (chefId: string) =>
  prisma.rating.aggregate({ where: { chefId }, _avg: { score: true }, _count: true });

export const set = (raterId: string, chefId: string, score: number) =>
  prisma.rating.upsert({
    where: { raterId_chefId: { raterId, chefId } },
    create: { raterId, chefId, score },
    update: { score },
    select: { score: true },
  });

export const remove = (raterId: string, chefId: string) =>
  prisma.rating.deleteMany({ where: { raterId, chefId } });
