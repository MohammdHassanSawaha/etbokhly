import { z } from "zod";
import { text, id } from "../../utils/schema.js";

export const tagInput = z.object({ name: text });

export const tagIds = z
  .array(id)
  .max(3, "Select up to three tags.")
  .refine((ids) => new Set(ids).size === ids.length, "Duplicate tags");
