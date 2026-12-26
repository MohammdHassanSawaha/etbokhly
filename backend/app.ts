import { errorHandler } from "./utils/http.js";
import authRoutes from "./modules/auth/auth.routes.js";
import express from "express";
import userRoute from "./modules/user/user.routes.js";
import tagRoute from "./modules/tag/tag.routes.js";
import mealRoute from "./modules/meal/meal.routes.js";
import adminRoute from "./modules/admin/admin.routes.js";
import mealTagRoute from "./modules/mealTag/mealTag.routes.js";
import orderRoute from "./modules/order/order.routes.js";
import chefRoute from "./modules/chef/chef.routes.js";
import homeRoute from "./modules/home/home.routes.js";
import likeRoute from "./modules/like/like.routes.js";
import followRoute from "./modules/follow/follow.routes.js";
import ratingRoute from "./modules/rating/rating.routes.js";

export const app = express();

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

app.use(express.json());
app.use(["/user", "/api/v1/users"], authRoutes, userRoute);
app.use("/admin", adminRoute);
app.use(["/meal", "/api/v1/meals"], mealRoute);
app.use(["/tag", "/api/v1/tags"], tagRoute);
app.use("/mealtag", mealTagRoute);
app.use("/order", orderRoute);
app.use("/chef", chefRoute);
app.use("/home", homeRoute);
app.use("/like", likeRoute);
app.use("/follow", followRoute);
app.use("/rating", ratingRoute);
app.use("/api/v1/home", homeRoute);

app.use(errorHandler);
