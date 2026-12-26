import { endpoint, actor } from "../../utils/http.js";
import { byId } from "../../utils/schema.js";
import { pagination } from "../../utils/pagination.js";
import * as schema from "./order.schema.js";
import * as service from "./order.service.js";

export const addToCart = endpoint(
  { body: schema.cart },
  ({ body }, req) => service.add(actor(req).id, body.items),
  201,
);

export const createOrder = addToCart;
export const getAllCartOrders = endpoint({}, (_, req) => service.cart(actor(req).id, "cart"));

export const getCheckoutSummary = endpoint({}, (_, req) => service.cart(actor(req).id, "summary"));

export const checkout = endpoint({ body: schema.checkout }, ({ body }, req) =>
  service.checkout(actor(req).id, body.note),
);

export const getOrder = endpoint({ params: byId }, async ({ params }, req) => ({
  data: await service.get(actor(req), params.id),
}));

const orders = (scope: "me" | "chef" | "all", period?: "current" | "previous") =>
  endpoint({ query: pagination }, ({ query }, req) =>
    service.orders(actor(req), query, scope, period),
  );

export const getAllOrders = orders("all");
export const getMyOrders = orders("me");
export const getMyCurrentOrders = orders("me", "current");
export const getMyPreviousOrders = orders("me", "previous");
export const getChefOrders = orders("chef");
export const getChefCurrentOrders = orders("chef", "current");
export const getChefPreviousOrders = orders("chef", "previous");

export const updateOrderStatus = endpoint(
  { params: byId, body: schema.status },
  async ({ params, body }, req) => ({
    data: await service.transition(actor(req), params.id, body.status),
  }),
);

export const acceptOrder = endpoint({ params: byId }, async ({ params }, req) => ({
  data: await service.transition(actor(req), params.id, "accepted"),
}));

export const rejectOrder = endpoint(
  { params: byId, body: schema.rejection },
  async ({ params, body }, req) => ({
    data: await service.transition(actor(req), params.id, "rejected", body.rejectionReason),
  }),
);

export const deliverOrder = endpoint({ params: byId }, async ({ params }, req) => ({
  data: await service.transition(actor(req), params.id, "delivered"),
}));

export const updateOrderItemQuantity = endpoint(
  { params: schema.itemParams, body: schema.quantity },
  async ({ params, body }, req) => ({
    data: await service.editItem(actor(req), params.id, params.itemId, body.quantity),
  }),
);

export const deleteOrderItem = endpoint({ params: schema.itemParams }, async ({ params }, req) => ({
  data: await service.editItem(actor(req), params.id, params.itemId),
}));
