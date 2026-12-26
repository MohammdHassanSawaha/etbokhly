import { endpoint } from "../../utils/http.js";
import { byId } from "../../utils/schema.js";
import { filters } from "./meal.schema.js";
import * as service from "./meal.service.js";

export const getAllMeals = endpoint({ query: filters }, ({ query }, req) =>
  service.menu(query, req.user?.id),
);

export const getMeal = endpoint({ params: byId }, async ({ params }, req) => ({
  data: await service.details(params.id, req.user),
}));

export const getMealTags = endpoint({}, async () => ({ data: await service.tags() }));
