import { z } from "zod";
import { pagination } from "../../utils/pagination.js";
import { text } from "../../utils/schema.js";
import { tagIds } from "../tag/tag.schema.js";

export const filters = z
  .object({ q: z.string().trim().optional(), tag: z.string().trim().optional() })
  .and(pagination.transform((page) => ({ page })));

const price = z
  .union([
    z.number(),
    z
      .string()
      .regex(/^\d+(\.\d{1,2})?$/)
      .transform(Number),
  ])
  .pipe(z.number().positive().max(99999999.99).multipleOf(0.01));

export const mealInput = z.strictObject({
  title: text,
  photo: z.httpUrl(),
  content: text,
  price,
  tagIds: tagIds.optional(),
});

export const mealEdit = mealInput
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Provide meal fields");

export type MealInput = z.output<typeof mealInput>;
export type MealEdit = z.output<typeof mealEdit>;
export type Filters = z.output<typeof filters>;
