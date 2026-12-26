import { z } from "zod";
import { email, password, text } from "../../utils/schema.js";

export const bearerToken = z
  .string()
  .regex(/^Bearer \S+$/i)
  .transform((header) => header.slice("Bearer ".length));

export const login = z.strictObject({ email, password: z.string().min(1) });
const confirmation = { password, confirmPassword: z.string() };

const matches = (data: { password: string; confirmPassword: string }) =>
  data.password === data.confirmPassword;

export const signup = z
  .strictObject({ ...confirmation, email, full_name: text.max(255) })
  .refine(matches, "Passwords do not match");

export const update = z
  .strictObject({ ...confirmation, passwordCurrent: z.string().min(1) })
  .refine(matches, "Passwords do not match");

export const forgot = z.strictObject({ email });

export const reset = z.union([
  z
    .strictObject({ password, passwordConfirm: z.string() })
    .refine((value) => value.password === value.passwordConfirm, "Passwords do not match"),
  z.strictObject(confirmation).refine(matches, "Passwords do not match"),
]);

export const tokenParams = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) });

export type Signup = z.output<typeof signup>;
export type Login = z.output<typeof login>;
export type Update = z.output<typeof update>;
