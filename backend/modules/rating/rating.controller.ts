import { z } from "zod";
import { endpoint, actor } from "../../utils/http.js";
import { byChef, positiveInt } from "../../utils/schema.js";
import { rate } from "./rating.service.js";

const rating = z.strictObject({ score: positiveInt.pipe(z.number().max(5)) });

export const setChefRating = endpoint(
  { params: byChef, body: rating },
  async ({ params, body }, req) => ({ data: await rate(actor(req).id, params.chefId, body.score) }),
);

export const deleteChefRating = endpoint({ params: byChef }, async ({ params }, req) => ({
  data: await rate(actor(req).id, params.chefId),
}));
