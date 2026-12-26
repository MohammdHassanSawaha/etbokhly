import { prisma } from "../../lib/prisma.js";

export const byEmail = (email: string) => prisma.user.findUnique({ where: { email } });
export const byId = (id: string) => prisma.user.findUniqueOrThrow({ where: { id } });

export const sessionUser = (id: string) =>
  prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, passwordChangedAt: true },
  });

export const create = (full_name: string, email: string, password_hash: string) =>
  prisma.user.create({ data: { full_name, email, password_hash } });

export const startReset = (id: string, passwordResetToken: string) =>
  prisma.user.update({
    where: { id },
    data: { passwordResetToken, passwordResetExpires: new Date(Date.now() + 600000) },
  });

export const clearReset = (id: string, passwordResetToken: string) =>
  prisma.user.updateMany({
    where: { id, passwordResetToken },
    data: { passwordResetToken: null, passwordResetExpires: null },
  });

export const forReset = (passwordResetToken: string) =>
  prisma.user.findFirst({
    where: { passwordResetToken, passwordResetExpires: { gt: new Date() } },
    select: { id: true },
  });

export const change = (
  id: string,
  password_hash: string,
  condition:
    { password_hash: string } | { passwordResetToken: string; passwordResetExpires: { gt: Date } },
) =>
  prisma.user.update({
    where: { id, ...condition },
    data: {
      password_hash,
      passwordChangedAt: new Date(),
      passwordResetToken: null,
      passwordResetExpires: null,
    },
  });
