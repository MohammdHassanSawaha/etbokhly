import { defined } from "../../utils/schema.js";
import { prisma } from "../../lib/prisma.js";
import { bounds, list, type Page } from "../../utils/pagination.js";
import type { Application, Profile } from "./user.schema.js";

export const safeFields = {
  id: true,
  full_name: true,
  email: true,
  phone: true,
  location: true,
  bio: true,
  profile_image: true,
  role: true,
  chefRequestStatus: true,
  chefRequestRejectReason: true,
  createdAt: true,
  updatedAt: true,
} as const;

const statusFields = {
  role: true,
  chefRequestStatus: true,
  chefRequestRejectReason: true,
} as const;

export const all = (page: Page) =>
  list(
    page,
    prisma.user.findMany({ select: safeFields, orderBy: { id: "asc" }, ...bounds(page) }),
    () => prisma.user.count(),
  );

export const find = (id: string) =>
  prisma.user.findUniqueOrThrow({ where: { id }, select: safeFields });

export const linkedOrders = (id: string) =>
  prisma.order.count({
    where: { OR: [{ userId: id }, { chefId: id }, { items: { some: { meal: { user_id: id } } } }] },
  });

export const remove = (id: string) =>
  prisma.user.delete({
    where: {
      id,
      orders: { none: {} },
      chefOrders: { none: {} },
      meals: { none: { orderItems: { some: {} } } },
    },
    select: safeFields,
  });

export const update = (id: string, fields: Profile | { profile_image: string }) =>
  prisma.user.update({
    where: { id },
    data: {
      ...defined(fields),
      ...("email" in fields ? { passwordResetToken: null, passwordResetExpires: null } : {}),
    },
    select: safeFields,
  });

export const status = (id: string) =>
  prisma.user.findUniqueOrThrow({ where: { id }, select: statusFields });

export const apply = (id: string, input: Application) =>
  prisma.user.update({
    where: { id, role: "CUSTOMER" },
    data: { ...input, chefRequestStatus: "PENDING", chefRequestRejectReason: null },
    select: safeFields,
  });

export const findChef = (id: string) =>
  prisma.user.findUniqueOrThrow({ where: { id, role: "CHEF" }, select: { id: true } });
