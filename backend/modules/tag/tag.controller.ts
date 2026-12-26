import { endpoint } from "../../utils/http.js";
import { byId } from "../../utils/schema.js";
import { pagination } from "../../utils/pagination.js";
import { tagInput } from "./tag.schema.js";
import * as tags from "./tag.service.js";

export const getAllTags = endpoint({ query: pagination }, ({ query }) => tags.listTags(query));

export const getTag = endpoint({ params: byId }, async ({ params }) => ({
  data: await tags.getTag(params.id),
}));

export const createTag = endpoint(
  { body: tagInput },
  async ({ body }) => ({ data: await tags.createTag(body.name) }),
  201,
);

export const updateTag = endpoint({ params: byId, body: tagInput }, async ({ params, body }) => ({
  status: "Tag was updated",
  data: await tags.updateTag(params.id, body.name),
}));

export const deleteTag = endpoint({ params: byId }, async ({ params }) => ({
  status: "Tag was deleted",
  data: await tags.deleteTag(params.id),
}));
