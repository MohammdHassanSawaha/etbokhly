import { endpoint, actor } from "../../utils/http.js";
import { byMeal } from "../../utils/schema.js";
import { pagination } from "../../utils/pagination.js";
import { like, mine } from "./like.service.js";

export const addLike = endpoint(
  { params: byMeal },
  async ({ params }, req) => ({ data: await like(actor(req).id, params.mealId, true) }),
  201,
);

export const removeLike = endpoint({ params: byMeal }, async ({ params }, req) => ({
  data: await like(actor(req).id, params.mealId, false),
}));

export const getMyLikes = endpoint({ query: pagination }, ({ query }, req) =>
  mine(actor(req).id, query),
);
