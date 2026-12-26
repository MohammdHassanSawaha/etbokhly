import { endpoint, actor } from "../../utils/http.js";
import { byMeal } from "../../utils/schema.js";
import { assignment } from "./mealTag.schema.js";
import * as service from "./mealTag.service.js";

export const getMealTags = endpoint({ params: byMeal }, async ({ params }, req) => {
  const tags = await service.read(actor(req), params.mealId);
  return { results: tags.length, data: { tags } };
});

export const addTagToMeal = endpoint(
  { params: assignment },
  async ({ params }, req) => ({
    data: { mealTag: await service.change(actor(req), params.mealId, params.tagId, true) },
  }),
  201,
);

export const removeTagFromMeal = endpoint(
  { params: assignment },
  async ({ params }, req) => {
    await service.change(actor(req), params.mealId, params.tagId, false);
  },
  204,
);
