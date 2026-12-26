import type { RequestHandler, ErrorRequestHandler, Request } from "express";
import type { User } from "../generated/prisma/client.js";
import { Prisma } from "../generated/prisma/client.js";
import { MulterError } from "multer";
import { z } from "zod";
import AppError from "./appError.js";

export type Actor = Pick<User, "id" | "role">;

declare global {
  namespace Express {
    interface Request {
      user?: Actor;
    }
  }
}

export function actor(req: Request): Actor {
  if (!req.user) throw new AppError("Please sign in.", 401);
  return req.user;
}

// Parse only the requested parts of Express's request. The handler gets Zod's output types.
export function endpoint<S extends z.ZodRawShape>(
  shape: S,
  run: (input: z.output<z.ZodObject<S>>, req: Request) => Promise<object | void>,
  code = 200,
): RequestHandler {
  const schema = z.object(shape);
  return async (req, res) => {
    const input = schema.parse({
      params: req.params,
      query: req.query,
      body: req.body,
      file: req.file,
    });
    const result = await run(input, req);
    if (code === 204) {
      res.sendStatus(204);
      return;
    }
    res.status(code).json({ status: "success", ...result });
  };
}

function failure(err: unknown): [number, string] {
  if (err instanceof AppError) return [err.statusCode, err.message];
  if (err instanceof MulterError) return [400, err.message];
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        return [409, "A record with these values already exists."];
      case "P2025":
        return [404, "Record not found."];
      case "P2003":
        return [409, "The referenced record is missing or still in use."];
      case "P2034":
        return [409, "Concurrent change. Please retry."];
      case "P2000":
      case "P2020":
        return [400, "Value out of range."];
    }
  }
  if (
    err instanceof Error &&
    "status" in err &&
    typeof err.status === "number" &&
    err.status >= 400 &&
    err.status < 500
  )
    return [err.status, "Invalid request."];
  return [500, "Internal server error"];
}

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof z.ZodError) {
    const issues = err.issues.map(({ path, message }) => ({ field: path.join("."), message }));
    const first = issues[0];
    const message = first
      ? [first.field, first.message].filter(Boolean).join(" - ")
      : "Invalid request";
    res.status(400).json({ status: "fail", message, issues });
    return;
  }
  const [code, message] = failure(err);
  res.status(code).json({ status: code >= 500 ? "error" : "fail", message });
};
