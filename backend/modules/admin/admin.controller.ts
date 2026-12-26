import { z } from "zod";
import { endpoint } from "../../utils/http.js";
import { text, byId } from "../../utils/schema.js";
import { pagination } from "../../utils/pagination.js";
import * as service from "./admin.service.js";

const rejection = z.strictObject({ reason: text });

export const getChefRequests = endpoint({ query: pagination }, async ({ query }) => {
  const result = await service.chefs(query);
  return { ...result, results: result.data.length };
});

export const getAllMealRequests = endpoint({ query: pagination }, async ({ query }) => {
  const result = await service.meals(query);
  return { ...result, results: result.data.length };
});

export const approveChefRequest = endpoint({ params: byId }, async ({ params }) => ({
  data: await service.decideChef(params.id),
}));

export const rejectChefRequest = endpoint(
  { params: byId, body: rejection },
  async ({ params, body }) => ({ data: await service.decideChef(params.id, body.reason) }),
);

export const approveMeal = endpoint({ params: byId }, async ({ params }) => ({
  data: await service.decideMeal(params.id),
  message: "Meal request approved successfully.",
}));

export const rejectMeal = endpoint({ params: byId, body: rejection }, async ({ params, body }) => ({
  data: await service.decideMeal(params.id, body.reason),
  message: "Meal request rejected successfully.",
}));
