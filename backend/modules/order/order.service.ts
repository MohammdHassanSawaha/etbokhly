import { Prisma, type OrderStatus, type OrderItem } from "../../generated/prisma/client.js";
import AppError from "../../utils/appError.js";
import type { Actor } from "../../utils/http.js";
import type { Page } from "../../utils/pagination.js";
import type { Item } from "./order.schema.js";
import * as repo from "./order.repository.js";

function money(items: Pick<OrderItem, "price" | "quantity">[]) {
  const total = items.reduce(
    (sum, item) => sum.plus(item.price.times(item.quantity)),
    new Prisma.Decimal(0),
  );
  if (total.greaterThan("99999999.99"))
    throw new AppError("Order total exceeds the supported range.", 400);
  return total;
}

function currentTotal(order: repo.FullOrder) {
  return money(order.items.map((item) => ({ quantity: item.quantity, price: item.meal.price })));
}

function summary(orders: repo.FullOrder[], mode: "cart" | "summary" | "checkout") {
  const total = orders
    .reduce(
      (sum, order) => sum.plus(mode === "summary" ? currentTotal(order) : order.total),
      new Prisma.Decimal(0),
    )
    .toNumber();
  return {
    data: orders,
    results: orders.length,
    ...(mode === "cart" ? { cartTotal: total } : { checkoutTotal: total }),
  };
}

export async function cart(userId: string, mode: "cart" | "summary") {
  return summary(await repo.cart(userId), mode);
}

function combine(items: Item[]) {
  const quantities = new Map<string, number>();
  for (const { mealId, quantity } of items)
    quantities.set(mealId, (quantities.get(mealId) ?? 0) + quantity);
  return quantities;
}

export async function add(userId: string, items: Item[]) {
  const amounts = combine(items);
  const orders = await repo.transaction(async (tx) => {
    const meals = await repo.meals(tx, [...amounts.keys()]);
    if (meals.length !== amounts.size) throw new AppError("Meal not found.", 404);
    const groups = new Map<string, typeof meals>();
    for (const meal of meals) {
      if (meal.mealRequestStatus !== "APPROVED") throw new AppError("Meal unavailable.", 400);
      const group = groups.get(meal.user_id) ?? [];
      group.push(meal);
      groups.set(meal.user_id, group);
    }
    for (const [chefId, group] of groups) {
      const order = await repo.getOrCreate(tx, userId, chefId);
      for (const meal of group) {
        const existing = order.items.find((i) => i.mealId === meal.id);
        const quantity = (existing?.quantity ?? 0) + (amounts.get(meal.id) ?? 0);
        if (quantity > 2147483647) throw new AppError("Quantity is too large.", 400);
        await repo.saveItem(tx, order.id, existing?.id, {
          mealId: meal.id,
          mealName: meal.title,
          price: meal.price,
          quantity,
        });
      }
      await repo.saveCart(tx, order.id, money(await repo.items(tx, order.id)));
    }
    return repo.cart(userId, tx);
  });
  return summary(orders, "cart");
}

export async function checkout(userId: string, note?: string) {
  const orders = await repo.transaction(async (tx) => {
    const carts = await repo.cart(userId, tx);
    if (!carts.length) throw new AppError("Your cart is empty.", 400);
    const placed = [];
    for (const order of carts) {
      if (!order.items.length) throw new AppError("An order has no items.", 409);
      for (const item of order.items) {
        const meal = item.meal;
        if (meal.mealRequestStatus !== "APPROVED" || meal.user_id !== order.chefId)
          throw new AppError("A meal is no longer available.", 409);
        await repo.saveItem(tx, order.id, item.id, {
          mealId: meal.id,
          mealName: meal.title,
          quantity: item.quantity,
          price: meal.price,
        });
      }
      placed.push(await repo.submit(tx, order.id, currentTotal(order), note || null));
    }
    return placed;
  });
  return summary(orders, "checkout");
}

export function editItem(actor: Actor, id: string, itemId: string, quantity?: number) {
  return repo.transaction(async (tx) => {
    const order = await repo.one(id, tx);
    if (actor.id !== order.userId && actor.role !== "ADMIN")
      throw new AppError("Access denied.", 403);
    if (order.paymentStatus !== "unpaid" || order.status !== null)
      throw new AppError("Only carts can be modified.", 400);
    if (!order.items.some((i) => i.id === itemId)) throw new AppError("Order item not found.", 404);
    if (quantity === undefined) await repo.removeItem(tx, id, itemId);
    else await repo.setQuantity(tx, id, itemId, quantity);
    const items = await repo.items(tx, id);
    return items.length ? repo.saveCart(tx, id, money(items)) : repo.removeCart(tx, id);
  });
}

export async function get(actor: Actor, id: string) {
  const order = await repo.one(id);
  if (
    actor.role !== "ADMIN" &&
    actor.id !== order.userId &&
    !(actor.role === "CHEF" && order.chefId === actor.id && order.paymentStatus === "paid")
  )
    throw new AppError("Access denied.", 403);
  return order;
}

export async function orders(
  actor: Actor,
  page: Page,
  scope: "all" | "me" | "chef",
  period?: "current" | "previous",
) {
  const filter: Prisma.OrderWhereInput =
    scope === "chef"
      ? { chefId: actor.id }
      : scope === "all" && actor.role === "ADMIN"
        ? {}
        : { userId: actor.id };
  if (period)
    filter.status = {
      in: period === "current" ? ["pending", "accepted"] : ["rejected", "delivered"],
    };
  const result = await repo.paid(filter, page);
  return { ...result, results: result.data.length };
}

export async function transition(actor: Actor, id: string, status: OrderStatus, reason?: string) {
  const order = await repo.one(id);
  if (actor.role !== "ADMIN" && (actor.role !== "CHEF" || actor.id !== order.chefId))
    throw new AppError("Access denied.", 403);
  if (order.paymentStatus !== "paid") throw new AppError("A cart has no order status.", 400);
  if (actor.role !== "ADMIN") {
    const from = status === "delivered" ? "accepted" : "pending";
    if (order.status !== from)
      throw new AppError("Order must be " + from + " before it can be " + status + ".", 400);
  }
  return repo.changeStatus(order, status, status === "rejected" ? (reason ?? null) : null);
}
