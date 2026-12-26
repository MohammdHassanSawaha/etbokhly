import { z } from "zod";

export const id = z.guid().toLowerCase();
export const byId = z.object({ id });
export const byChef = z.object({ chefId: id });
export const byMeal = z.object({ mealId: id });
export const text = z.string().trim().min(1);
export const email = z.string().trim().max(255).pipe(z.email());

export const positiveInt = z
  .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
  .pipe(z.int32().positive());

export const password = z
  .string()
  .min(8)
  .refine((p) => Buffer.byteLength(p) <= 72, "Password exceeds 72 bytes");

export const imageFile = z.object({
  mimetype: z.string().regex(/^image\//),
  buffer: z.instanceof(Buffer).refine((b) => b.length > 0),
});

// Zod optional fields can be undefined. Omit them before writing partial updates.
export function defined<T extends object>(fields: T) {
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)) as {
    [K in keyof T]: Exclude<T[K], undefined>;
  };
}
