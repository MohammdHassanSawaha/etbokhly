import nodemailer from "nodemailer";
import { z } from "zod";
import { positiveInt, text } from "./schema.js";
import AppError from "./appError.js";

const settings = z.object({
  EMAIL_HOST: text,
  EMAIL_PORT: positiveInt.refine((port) => port <= 65535),
  EMAIL_USERNAME: text,
  EMAIL_PASSWORD: text,
});

export async function sendEmail(to: string, subject: string, message: string) {
  const config = settings.safeParse(process.env);
  if (!config.success) throw new AppError("Email is not configured.", 503);
  const {
    EMAIL_HOST: host,
    EMAIL_PORT: port,
    EMAIL_USERNAME: user,
    EMAIL_PASSWORD: pass,
  } = config.data;
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  await transport.sendMail({ from: user, to, subject, text: message });
}
