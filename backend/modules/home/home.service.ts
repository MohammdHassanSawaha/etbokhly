import { decorate } from "../meal/meal.service.js";
import * as repo from "./home.repository.js";

export async function home(viewer?: string) {
  const [meals, chefs] = await Promise.all([repo.latest(viewer), repo.chefs()]);
  return { meals: meals.map(decorate), chefs };
}
