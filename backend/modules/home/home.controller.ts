import { endpoint } from "../../utils/http.js";
import { home } from "./home.service.js";

export const getHomeData = endpoint({}, async (_, req) => ({ data: await home(req.user?.id) }));
