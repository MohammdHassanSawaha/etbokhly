import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { z } from "zod";

const connectionString = z.url({ protocol: /^postgres(ql)?$/ }).parse(process.env.DATABASE_URL);

const adapter = new PrismaPg({ connectionString });

export const prisma = new PrismaClient({ adapter });
