import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import AppError from "../../utils/appError.js";

// Rely on the database constraints so concurrent writes get the same errors.
function handleTagError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") throw new AppError("Tag already exists!", 409);
    if (error.code === "P2025") throw new AppError("Tag not found!", 404);
  }
  throw error;
}

export const tagRepository = {
  findAll(pagination: { skip?: number; take?: number }) {
    return prisma.tag.findMany({ ...pagination, orderBy: { name: "asc" } });
  },

  count() {
    return prisma.tag.count();
  },

  findById(id: string) {
    return prisma.tag.findUniqueOrThrow({ where: { id } }).catch(handleTagError);
  },

  create(name: string) {
    return prisma.tag.create({ data: { name } }).catch(handleTagError);
  },

  update(id: string, name: string) {
    return prisma.tag.update({ where: { id }, data: { name } }).catch(handleTagError);
  },

  delete(id: string) {
    return prisma.tag.delete({ where: { id } }).catch(handleTagError);
  },
};
