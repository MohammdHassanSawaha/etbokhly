import { z } from "zod";
import { OrderStatus } from "../../generated/prisma/client.js";
import { id, positiveInt, text, byId } from "../../utils/schema.js";

const item = z.union([
  z.strictObject({ mealId: id, quantity: positiveInt.default(1) }),
  z
    .strictObject({ meal_id: id, quantity: positiveInt.default(1) })
    .transform(({ meal_id, quantity }) => ({ mealId: meal_id, quantity })),
]);

export type Item = z.output<typeof item>;

export const cart = z.strictObject({ items: z.array(item).min(1) });

export const checkout = z
  .strictObject({ note: z.string().trim().max(2000).optional() })
  .default({});

export const rejection = z.strictObject({ rejectionReason: text });
export const status = z.strictObject({ status: z.enum(OrderStatus) });
export const quantity = z.strictObject({ quantity: positiveInt });
export const itemParams = byId.extend({ itemId: id });
