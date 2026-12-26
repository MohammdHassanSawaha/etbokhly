import { prisma } from "../../lib/prisma.js";
import type { Prisma, OrderStatus } from "../../generated/prisma/client.js";
import { list, bounds, type Page } from "../../utils/pagination.js";
import { contact } from "../meal/meal.repository.js";

const participant = { select: { ...contact, location: true } };

const include = {
  user: participant,
  chef: participant,
  items: {
    include: {
      meal: {
        select: {
          id: true,
          title: true,
          photo: true,
          price: true,
          user_id: true,
          mealRequestStatus: true,
        },
      },
    },
  },
} as const;

export type FullOrder = Prisma.OrderGetPayload<{ include: typeof include }>;
export type Tx = Prisma.TransactionClient;

export function transaction<T>(run: (tx: Tx) => Promise<T>) {
  return prisma.$transaction(run, { isolationLevel: "Serializable" });
}

export const cart = (userId: string, tx: Tx = prisma) =>
  tx.order.findMany({
    where: { userId, paymentStatus: "unpaid" },
    orderBy: { createdAt: "desc" },
    include,
  });

export const one = (id: string, tx: Tx = prisma) =>
  tx.order.findUniqueOrThrow({ where: { id }, include });

export const meals = (tx: Tx, ids: string[]) =>
  tx.meal.findMany({
    where: { id: { in: ids } },
    select: { id: true, user_id: true, title: true, price: true, mealRequestStatus: true },
  });

export async function getOrCreate(tx: Tx, userId: string, chefId: string) {
  const where = { userId, chefId, paymentStatus: "unpaid" } as const;
  return (
    (await tx.order.findFirst({ where, include })) ??
    tx.order.create({ data: { ...where, total: 0 }, include })
  );
}

export function saveItem(
  tx: Tx,
  orderId: string,
  itemId: string | undefined,
  data: Pick<Prisma.OrderItemUncheckedCreateInput, "mealId" | "mealName" | "quantity" | "price">,
) {
  return itemId
    ? tx.orderItem.update({ where: { id: itemId, orderId }, data })
    : tx.orderItem.create({ data: { orderId, ...data } });
}

export const setQuantity = (tx: Tx, orderId: string, id: string, quantity: number) =>
  tx.orderItem.update({ where: { id, orderId }, data: { quantity } });

export const removeItem = (tx: Tx, orderId: string, id: string) =>
  tx.orderItem.delete({ where: { id, orderId } });

export const items = (tx: Tx, orderId: string) => tx.orderItem.findMany({ where: { orderId } });

export const saveCart = (tx: Tx, id: string, total: Prisma.Decimal) =>
  tx.order.update({ where: { id, paymentStatus: "unpaid" }, data: { total }, include });

export const removeCart = (tx: Tx, id: string) =>
  tx.order.delete({ where: { id, paymentStatus: "unpaid" }, include });

export const submit = (tx: Tx, id: string, total: Prisma.Decimal, note: string | null) =>
  tx.order.update({
    where: { id, paymentStatus: "unpaid" },
    data: { total, note, paymentStatus: "paid", status: "pending" },
    include,
  });

export function paid(filter: Prisma.OrderWhereInput, page: Page) {
  const where = { ...filter, paymentStatus: "paid" } as const;
  return list(
    page,
    prisma.order.findMany({
      where,
      include,
      ...bounds(page),
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    }),
    () => prisma.order.count({ where }),
  );
}

export function changeStatus(
  order: FullOrder,
  status: OrderStatus,
  rejectionReason: string | null,
) {
  return prisma.order.update({
    where: { id: order.id, chefId: order.chefId, status: order.status, paymentStatus: "paid" },
    data: { status, rejectionReason },
    include,
  });
}
