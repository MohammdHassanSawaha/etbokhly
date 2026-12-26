import type { RequestHandler } from "express";
import { endpoint, actor } from "../../utils/http.js";
import * as schema from "./auth.schema.js";
import * as service from "./auth.service.js";

export const signup = endpoint({ body: schema.signup }, ({ body }) => service.signup(body), 201);

export const login = endpoint({ body: schema.login }, ({ body }) => service.login(body));

export const forgetPassword = endpoint({ body: schema.forgot }, ({ body }) =>
  service.forgetPassword(body.email),
);

export const resetPassword = endpoint(
  { params: schema.tokenParams, body: schema.reset },
  ({ params, body }) => service.resetPassword(params.token, body.password),
);

export const updatePassword = endpoint({ body: schema.update }, ({ body }, req) =>
  service.updatePassword(actor(req).id, body),
);

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie("jwt").json({ status: "success" });
};
