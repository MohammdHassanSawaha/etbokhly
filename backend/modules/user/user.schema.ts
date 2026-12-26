import { z } from "zod";
import { text, email } from "../../utils/schema.js";

export const update = z
  .strictObject({
    full_name: text.max(255),
    email,
    bio: z.string().trim().nullable(),
    location: z.string().trim().nullable(),
    phone: z.string().trim().nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Provide profile fields");

export const chefRequest = z.strictObject({ bio: text, location: text, phone: text });

export type Profile = z.output<typeof update>;
export type Application = z.output<typeof chefRequest>;
