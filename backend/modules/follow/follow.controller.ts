import { endpoint, actor } from "../../utils/http.js";
import { byId, byChef } from "../../utils/schema.js";
import { pagination } from "../../utils/pagination.js";
import { follow, connections } from "./follow.service.js";

export const addFollow = endpoint(
  { params: byChef },
  async ({ params }, req) => ({ data: await follow(actor(req).id, params.chefId, true) }),
  201,
);

export const removeFollow = endpoint({ params: byChef }, async ({ params }, req) => ({
  data: await follow(actor(req).id, params.chefId, false),
}));

export const getMyFollowing = endpoint({ query: pagination }, ({ query }, req) =>
  connections(actor(req).id, query, "mine"),
);

export const getChefFollowers = endpoint(
  { params: byId, query: pagination },
  ({ params, query }, req) => connections(params.id, query, "followers", req.user?.id),
);

export const getChefFollowing = endpoint(
  { params: byId, query: pagination },
  ({ params, query }, req) => connections(params.id, query, "following", req.user?.id),
);
