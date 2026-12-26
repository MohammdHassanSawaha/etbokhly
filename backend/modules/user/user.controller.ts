import { actor, endpoint } from "../../utils/http.js";
import { byId, imageFile } from "../../utils/schema.js";
import { pagination } from "../../utils/pagination.js";
import * as schema from "./user.schema.js";
import * as service from "./user.service.js";

export const getAllUsers = endpoint({ query: pagination }, ({ query }) => service.all(query));

export const getMe = endpoint({}, async (_, req) => ({
  data: await service.get(actor(req), actor(req).id),
}));

export const getUser = endpoint({ params: byId }, async ({ params }, req) => ({
  data: await service.get(actor(req), params.id),
}));

export const updateUser = endpoint(
  { params: byId, body: schema.update },
  async ({ params, body }, req) => ({
    status: "User was updated",
    data: await service.update(actor(req), params.id, body),
  }),
);

export const deleteUser = endpoint({ params: byId }, async ({ params }) => ({
  status: "User was deleted",
  data: await service.remove(params.id),
}));

export const getChefRequestStatus = endpoint({}, async (_, req) => ({
  data: await service.status(actor(req).id),
}));

export const requestChef = endpoint({ body: schema.chefRequest }, async ({ body }, req) => ({
  data: await service.requestChef(actor(req), body),
  message: "Your Chef request has been sent.",
}));

export const uploadAvatar = endpoint({ file: imageFile }, ({ file }, req) =>
  service.uploadAvatar(actor(req).id, file),
);
