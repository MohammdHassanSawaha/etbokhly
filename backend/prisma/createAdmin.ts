import "dotenv/config";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { email, password } from "../utils/schema.js";

try {
  const config = z.object({ ADMIN_EMAIL: email, ADMIN_PASSWORD: password }).parse(process.env);
  const admin = await prisma.user.upsert({
    where: { email: config.ADMIN_EMAIL },
    update: {},
    create: {
      full_name: "System Admin",
      email: config.ADMIN_EMAIL,
      password_hash: await bcrypt.hash(config.ADMIN_PASSWORD, 12),
      role: "ADMIN",
    },
    select: { id: true, role: true },
  });
  if (admin.role !== "ADMIN") throw new Error("Email already belongs to a non-admin account.");
  console.log("Admin account ready", admin.id);
} finally {
  await prisma.$disconnect();
}
