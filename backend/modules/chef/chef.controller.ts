import { actor, endpoint } from "../../utils/http.js";
import { byId, imageFile } from "../../utils/schema.js";
import { pagination } from "../../utils/pagination.js";
import { uploadImage } from "../../utils/upload.js";
import { mealEdit, mealInput } from "../meal/meal.schema.js";
import * as service from "./chef.service.js";

export const requestMeal = endpoint(
  { body: mealInput },
  async ({ body }, req) => ({
    data: await service.create(actor(req).id, body),
    message: "Your Meal request has been sent.",
  }),
  201,
);

export const updateMeal = endpoint(
  { params: byId, body: mealEdit },
  async ({ params, body }, req) => ({
    data: await service.update(params.id, actor(req).id, body),
    message: "Meal was updated successfully",
  }),
);

export const deleteMeal = endpoint({ params: byId }, async ({ params }, req) => ({
  status: "Meal was deleted",
  data: await service.remove(params.id, actor(req).id),
}));

export const uploadMealPhoto = endpoint({ file: imageFile }, async ({ file }, req) => ({
  url: await uploadImage(file, actor(req).id, "meals"),
  message: "Meal image uploaded successfully.",
}));

export const getMealRequestStatus = endpoint({ query: pagination }, ({ query }, req) =>
  service.mine(actor(req).id, query),
);

export const getPublicChefProfile = endpoint(
  { params: byId, query: pagination },
  ({ params, query }, req) => service.profile(params.id, query, req.user?.id),
);
