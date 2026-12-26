import type { Actor } from "../../utils/http.js";
import AppError from "../../utils/appError.js";
import { uploadImage } from "../../utils/upload.js";
import type { Profile, Application } from "./user.schema.js";
import * as repo from "./user.repository.js";

export { all, status } from "./user.repository.js";

export async function remove(id: string) {
  if (await repo.linkedOrders(id))
    throw new AppError("Cannot delete an account linked to carts or orders.", 409);
  return repo.remove(id);
}

function authorize(actor: Actor, id: string) {
  if (actor.id !== id && actor.role !== "ADMIN") throw new AppError("Access denied.", 403);
}

export function get(actor: Actor, id: string) {
  authorize(actor, id);
  return repo.find(id);
}

export function update(actor: Actor, id: string, input: Profile) {
  authorize(actor, id);
  return repo.update(id, input);
}

export async function uploadAvatar(id: string, file: Parameters<typeof uploadImage>[0]) {
  const url = await uploadImage(file, id, "avatars");
  await repo.update(id, { profile_image: url });
  return { url, message: "Avatar uploaded successfully." };
}

export async function requestChef(actor: Actor, input: Application) {
  if (actor.role !== "CUSTOMER") throw new AppError("Only customers may apply.", 403);
  return repo.apply(actor.id, input);
}
