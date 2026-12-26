import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import type { User } from "../../generated/prisma/client.js";
import AppError from "../../utils/appError.js";
import { sendEmail } from "../../utils/email.js";
import { id } from "../../utils/schema.js";
import * as repo from "./auth.repository.js";
import type { Signup, Login, Update } from "./auth.schema.js";

const secret = z
  .string()
  .refine((value) => value.trim().length > 0, "JWT_SECRET must be configured")
  .parse(process.env.JWT_SECRET);

const expiresIn = z
  .string()
  .regex(/^\d+(ms|s|m|h|d|w|y)$/i)
  .parse(process.env.JWT_EXPIRES_IN ?? "90d") as NonNullable<jwt.SignOptions["expiresIn"]>;

const payload = z.object({ id, iat: z.number(), changed: z.number().optional() });

function session(user: User) {
  const { password_hash, passwordResetToken, passwordResetExpires, passwordChangedAt, ...profile } =
    user;
  const token = jwt.sign({ id: user.id, changed: passwordChangedAt?.getTime() ?? 0 }, secret, {
    expiresIn,
  });
  return { token, data: { user: profile } };
}

export async function authenticate(token: string) {
  let claims: z.output<typeof payload>;
  try {
    claims = payload.parse(jwt.verify(token, secret, { algorithms: ["HS256"] }));
  } catch {
    throw new AppError("Invalid or expired token.", 401);
  }
  const user = await repo.sessionUser(claims.id);
  if (!user) throw new AppError("Account no longer exists.", 401);
  const changed = user.passwordChangedAt?.getTime() ?? 0;
  if (claims.changed !== undefined ? claims.changed !== changed : claims.iat * 1000 < changed)
    throw new AppError("Password changed. Please sign in again.", 401);
  return { id: user.id, role: user.role };
}

export async function signup(input: Signup) {
  const user = await repo.create(
    input.full_name,
    input.email,
    await bcrypt.hash(input.password, 12),
  );
  return session(user);
}

export async function login(input: Login) {
  const user = await repo.byEmail(input.email);
  if (!user || !(await bcrypt.compare(input.password, user.password_hash)))
    throw new AppError("Invalid email or password.", 401);
  return session(user);
}

export async function updatePassword(id: string, input: Update) {
  const user = await repo.byId(id);
  if (!(await bcrypt.compare(input.passwordCurrent, user.password_hash)))
    throw new AppError("Your current password is wrong.", 401);
  return session(
    await repo.change(id, await bcrypt.hash(input.password, 12), {
      password_hash: user.password_hash,
    }),
  );
}

const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export async function forgetPassword(email: string) {
  const response = { message: "If the account exists, a reset email will be sent." };
  const user = await repo.byEmail(email);
  if (!user) return response;
  const token = randomBytes(32).toString("hex");
  const hash = digest(token);
  await repo.startReset(user.id, hash);
  try {
    const base = z
      .httpUrl()
      .parse(process.env.API_BASE_URL ?? "http://localhost:" + (process.env.PORT ?? 4000));
    const url = base.replace(/\/$/, "") + "/user/resetpassword/" + token;
    await sendEmail(
      email,
      "Password reset (valid for 10 minutes)",
      "Submit a PATCH request with password and passwordConfirm to " +
        url +
        "\nIgnore this message if you did not request a reset.",
    );
  } catch {
    await repo.clearReset(user.id, hash);
    throw new AppError("Unable to send reset email.", 503);
  }
  return response;
}

export async function resetPassword(token: string, password: string) {
  const passwordResetToken = digest(token);
  const user = await repo.forReset(passwordResetToken);
  if (!user) throw new AppError("Token is invalid or has expired.", 400);
  return session(
    await repo.change(user.id, await bcrypt.hash(password, 12), {
      passwordResetToken,
      passwordResetExpires: { gt: new Date() },
    }),
  );
}
