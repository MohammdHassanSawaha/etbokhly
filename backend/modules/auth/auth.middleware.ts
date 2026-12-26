import type { RequestHandler } from "express";
import AppError from "../../utils/appError.js";
import { bearerToken } from "./auth.schema.js";
import { authenticate } from "./auth.service.js";

export const protect: RequestHandler = async (req, _res, next) => {
  const token = bearerToken.safeParse(req.headers.authorization);
  if (!token.success) throw new AppError("Please sign in.", 401);
  req.user = await authenticate(token.data);
  next();
};

export const optionalProtect: RequestHandler = (req, res, next) =>
  req.headers.authorization ? protect(req, res, next) : next();

const requireRole =
  (role: "ADMIN" | "CHEF"): RequestHandler =>
  (req, _res, next) => {
    if (req.user?.role !== role)
      throw new AppError(role === "ADMIN" ? "Admins only" : "Chefs only", 403);
    next();
  };

export const restrictToAdmin = requireRole("ADMIN");
export const restrictToChef = requireRole("CHEF");
