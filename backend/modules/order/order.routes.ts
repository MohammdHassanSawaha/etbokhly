import express from "express";
import * as orderController from "./order.controller.js";
import { protect, restrictToAdmin, restrictToChef } from "../auth/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.route("/").get(orderController.getAllOrders).post(orderController.createOrder);

router.route("/cart").get(orderController.getAllCartOrders).post(orderController.addToCart);

router.get("/checkout/summary", orderController.getCheckoutSummary);
router.post("/checkout", orderController.checkout);

router.get("/me", orderController.getMyOrders);
router.get("/me/current", orderController.getMyCurrentOrders);
router.get("/me/previous", orderController.getMyPreviousOrders);

router.get("/chef", restrictToChef, orderController.getChefOrders);
router.get("/chef/current", restrictToChef, orderController.getChefCurrentOrders);
router.get("/chef/previous", restrictToChef, orderController.getChefPreviousOrders);

router.route("/:id").get(orderController.getOrder);

router.patch("/:id/status", restrictToAdmin, orderController.updateOrderStatus);
router.patch("/:id/accept", restrictToChef, orderController.acceptOrder);
router.patch("/:id/reject", restrictToChef, orderController.rejectOrder);
router.patch("/:id/deliver", restrictToChef, orderController.deliverOrder);
router.patch("/:id/items/:itemId", orderController.updateOrderItemQuantity);
router.delete("/:id/items/:itemId", orderController.deleteOrderItem);

export default router;
