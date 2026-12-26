import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import type { Server } from "node:http";
import { after, before, beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import type { PrismaClient } from "../generated/prisma/client.js";

let db: PGlite;
let socket: PGLiteSocketServer;
let server: Server;
let prisma: PrismaClient;
let baseUrl: string;
let admin: string;
let customer: string;
let chef: string;
let otherChef: string;

async function request(method: string, path: string, token?: string, body?: unknown) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}

async function signup(role: "ADMIN" | "CUSTOMER" | "CHEF", name: string = role) {
  const email = `${name}@example.test`;
  const result = await request("POST", "/user/signup", undefined, {
    email,
    full_name: role,
    password: "test-password",
    confirmPassword: "test-password",
  });
  assert.equal(result.status, 201, result.body.message);
  assert.equal(result.body.data.user.password_hash, undefined);
  if (role !== "CUSTOMER") await prisma.user.update({ where: { email }, data: { role } });
  return result.body.token as string;
}

before(async () => {
  db = await PGlite.create();
  // Paginated requests run the page and count queries concurrently.
  socket = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 0, maxConnections: 10 });
  await socket.start();

  const migrations = (await readdir("prisma/migrations")).filter((name) => /^\d/.test(name));
  for (const migration of migrations.sort()) {
    await db.exec(await readFile(`prisma/migrations/${migration}/migration.sql`, "utf8"));
  }

  // Configure the isolated database before the app loads its Prisma singleton.
  process.env.DATABASE_URL = `postgresql://postgres:postgres@${socket.getServerConn()}/postgres`;
  process.env.JWT_SECRET = "api-test-secret";
  process.env.JWT_EXPIRES_IN = "1h";
  const { app } = await import("../app.js");
  prisma = (await import("../lib/prisma.js")).prisma;
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;
  admin = await signup("ADMIN");
  customer = await signup("CUSTOMER");
  chef = await signup("CHEF");
  otherChef = await signup("CHEF", "other");
});

after(async () => {
  await server?.[Symbol.asyncDispose]();
  await prisma?.$disconnect();
  await socket?.stop();
  await db?.close();
});

beforeEach(async () => {
  await db.exec("DELETE FROM orders; DELETE FROM meals; DELETE FROM tags");
});

test("Zod reports invalid fields together without returning submitted passwords", async () => {
  const result = await expectStatus(400, "POST", "/user/signup", undefined, {
    full_name: " ",
    email: "invalid",
    password: "secret",
    confirmPassword: "secret",
  });
  assert.equal(result.status, "fail");
  assert.equal(typeof result.message, "string");
  assert.deepEqual(result.issues.map((issue: { field: string }) => issue.field).sort(), [
    "body.email",
    "body.full_name",
    "body.password",
  ]);
  assert.ok(!JSON.stringify(result).includes("secret"));

  const invalidIds = await expectStatus(400, "POST", "/mealtag/bad/tags/bad", chef);
  assert.deepEqual(invalidIds.issues.map((issue: { field: string }) => issue.field).sort(), [
    "params.mealId",
    "params.tagId",
  ]);
  await expectStatus(401, "GET", "/user/me", "two parts");
});

test("direct tag assignments and meal edits share duplicate and count checks", async () => {
  const id = await meal(chef, false);
  const tags = await prisma.tag.createManyAndReturn({
    data: ["Soup", "Dinner", "Vegan", "Lunch"].map((name) => ({ name })),
  });
  const ids = tags.map((tag) => tag.id);
  const path = `/mealtag/${id}/tags/`;
  for (const tagId of ids.slice(0, 3)) {
    await expectStatus(201, "POST", path + tagId, chef);
  }
  await expectStatus(400, "POST", path + ids[3], chef);
  await expectStatus(400, "PATCH", "/chef/" + id, chef, { tagIds: ids });
  await expectStatus(204, "DELETE", path + ids[2], chef);
  await expectStatus(400, "POST", path + ids[0], chef);
  await expectStatus(400, "PATCH", "/chef/" + id, chef, { tagIds: [ids[0], ids[0]] });
  assert.equal(await prisma.mealTag.count({ where: { meal_id: id } }), 2);
});

test("reads require sign-in and only admins can write", async () => {
  const { id } = await prisma.tag.create({ data: { name: "Lunch" } });
  assert.equal((await request("GET", "/tag")).status, 401);
  assert.equal((await request("GET", `/tag/${id}`)).status, 401);
  assert.equal((await request("POST", "/tag", customer, { name: "Soup" })).status, 403);
  assert.equal((await request("PATCH", `/tag/${id}`, customer, { name: "Soup" })).status, 403);
  assert.equal((await request("DELETE", `/tag/${id}`, customer)).status, 403);
});

test("create, read, rename and delete preserve the response formats and only write name", async () => {
  const created = await request("POST", "/tag", admin, { name: "  Lunch  " });
  assert.equal(created.status, 201);
  const tag = created.body.data;
  assert.equal(tag.name, "Lunch");
  const path = `/tag/${tag.id}`;
  assert.deepEqual(await request("GET", path, customer), {
    status: 200,
    body: { status: "success", data: tag },
  });
  const renamed = { id: tag.id, name: "Dinner" };
  assert.deepEqual(await request("PATCH", path, admin, { name: "Dinner", id: "ignored" }), {
    status: 200,
    body: { status: "Tag was updated", data: renamed },
  });
  assert.deepEqual(await request("DELETE", path, admin), {
    status: 200,
    body: { status: "Tag was deleted", data: renamed },
  });
  assert.equal((await request("GET", path, customer)).status, 404);
  assert.equal((await request("PATCH", path, admin, { name: "New" })).status, 404);
  assert.equal((await request("DELETE", path, admin)).status, 404);
});

test("lists tags alphabetically and includes metadata only for paginated requests", async () => {
  const lunch = await prisma.tag.create({ data: { name: "Lunch" } });
  const dinner = await prisma.tag.create({ data: { name: "Dinner" } });
  assert.deepEqual((await request("GET", "/tag", customer)).body, {
    status: "success",
    data: [dinner, lunch],
  });
  assert.deepEqual((await request("GET", "/tag?page=2&limit=1", customer)).body, {
    status: "success",
    data: [lunch],
    meta: { page: 2, limit: 1, total: 2, totalPages: 2 },
  });
  assert.equal((await request("GET", "/tag?page=0", customer)).status, 400);
});

test("invalid inputs return 400 and duplicate names return 409", async () => {
  const { id } = await prisma.tag.create({ data: { name: "Lunch" } });
  await prisma.tag.create({ data: { name: "Dinner" } });
  assert.equal((await request("GET", "/tag/bad-id", customer)).status, 400);
  for (const name of [undefined, " ", 3, { set: "Dinner" }]) {
    assert.equal((await request("POST", "/tag", admin, { name })).status, 400);
    assert.equal((await request("PATCH", `/tag/${id}`, admin, { name })).status, 400);
  }
  assert.equal((await request("POST", "/tag", admin, { name: " Lunch " })).status, 409);
  assert.equal((await request("PATCH", `/tag/${id}`, admin, { name: "Dinner" })).status, 409);
});

async function expectStatus(
  status: number,
  method: string,
  path: string,
  token?: string,
  body?: unknown,
) {
  const result = await request(method, path, token, body);
  assert.equal(result.status, status, method + " " + path + " " + JSON.stringify(result.body));
  return result.body;
}
async function account(token: string): Promise<string> {
  const { data } = await expectStatus(200, "GET", "/user/profile", token);
  assert.equal(data.password_hash, undefined);
  assert.equal(data.passwordResetToken, undefined);
  return data.id;
}
async function meal(token = chef, approved = true, price = 10.25): Promise<string> {
  const body = {
    title: "Soup",
    price,
    photo: "https://example.test/meal.jpg",
    content: "Vegetables",
  };
  const { data } = await expectStatus(201, "POST", "/chef/createmeal", token, body);
  if (approved) await expectStatus(200, "PATCH", "/admin/meals/" + data.id + "/approve", admin);
  return data.id;
}
test("profile edits are scoped and privileged fields cannot be set", async () => {
  const id = await account(customer);
  const other = await account(admin);
  await expectStatus(401, "GET", "/user/me", "invalid");
  await expectStatus(403, "GET", "/user/" + other, customer);
  await expectStatus(403, "PATCH", "/user/" + other, customer, { bio: "test" });
  await expectStatus(400, "PATCH", "/user/" + id, customer, { role: "ADMIN" });
  await expectStatus(400, "PATCH", "/user/" + id, customer, { password_hash: "invalid" });
  const result = await expectStatus(200, "PATCH", "/api/v1/users/" + id, customer, {
    bio: "profile",
    phone: null,
  });
  assert.equal(result.status, "User was updated");
  assert.equal(result.data.role, "CUSTOMER");
  await expectStatus(400, "POST", "/user/avatar", customer);
  await expectStatus(400, "POST", "/chef/uploadphoto", chef);
  const users = await expectStatus(200, "GET", "/user?limit=1", admin);
  assert.equal(users.data[0].password_hash, undefined);
});
test("password changes invalidate previous tokens and enforce confirmation", async () => {
  const token = await signup("CUSTOMER", "password");
  const body = {
    passwordCurrent: "test-password",
    password: "new-password",
    confirmPassword: "new-password",
  };
  await expectStatus(400, "PATCH", "/user/updatepassword", token, {
    ...body,
    confirmPassword: "bad",
  });
  const result = await expectStatus(200, "PATCH", "/user/updatepassword", token, body);
  await expectStatus(401, "GET", "/user/me", token);
  await account(result.token);
  const login = await expectStatus(200, "POST", "/user/login", undefined, {
    email: "password@example.test",
    password: body.password,
  });
  assert.equal(login.data.user.password_hash, undefined);
  await expectStatus(400, "PATCH", "/user/resetpassword/invalid", undefined, body);
});
test("chef approval requires a pending customer application", async () => {
  const user = await signup("CUSTOMER", "candidate");
  const path = "/admin/chefs/" + (await account(user));
  await expectStatus(404, "PATCH", path + "/approve", admin);
  const fields = { bio: "Chef", phone: "123", location: "Damascus" };
  await expectStatus(200, "POST", "/user/requestchef", user, fields);
  await expectStatus(403, "PATCH", path + "/approve", customer);
  await expectStatus(400, "PATCH", path + "/reject", admin, { reason: " " });
  await expectStatus(200, "PATCH", path + "/reject", admin, { reason: "Please update" });
  await expectStatus(200, "POST", "/user/requestchef", user, fields);
  const approved = await expectStatus(200, "PATCH", path + "/approve", admin);
  assert.equal(approved.data.role, "CHEF");
  assert.equal(approved.data.password_hash, undefined);
  await expectStatus(200, "GET", "/chef/getcreatemealstatus", user);
});
test("only owners can edit meals and publishing requires review", async () => {
  const id = await meal(chef, false);
  const { id: tagId } = await prisma.tag.create({ data: { name: "Vegan" } });
  const assignment = "/mealtag/" + id + "/tags/" + tagId;
  const review = "/admin/meals/" + id;
  await expectStatus(404, "GET", "/meal/" + id);
  await expectStatus(404, "GET", "/mealtag/" + id, customer);
  await expectStatus(403, "PATCH", "/chef/" + id, otherChef, { title: "Changed" });
  await expectStatus(403, "DELETE", "/chef/" + id, otherChef);
  await expectStatus(403, "POST", assignment, customer);
  await expectStatus(201, "POST", assignment, chef);
  await expectStatus(204, "DELETE", assignment, chef);
  await expectStatus(200, "PATCH", review + "/approve", admin);
  await expectStatus(409, "POST", assignment, chef);
  await expectStatus(400, "PATCH", "/chef/" + id, chef, { price: -1 });
  await expectStatus(400, "PATCH", "/chef/" + id, chef, { tagIds: [tagId, tagId] });
  await expectStatus(200, "PATCH", "/chef/" + id, chef, { title: "New soup", tagIds: [tagId] });
  assert.equal((await expectStatus(200, "GET", "/meal/" + id)).data.title, "Soup");
  await expectStatus(200, "PATCH", review + "/reject", admin, { reason: "Changes required" });
  await expectStatus(200, "PATCH", "/chef/" + id, chef, { title: "Hot soup", tagIds: [tagId] });
  await expectStatus(200, "PATCH", review + "/approve", admin);
  const page = await expectStatus(200, "GET", "/api/v1/meals?tag=Vegan&q=hot&page=1");
  assert.equal(page.meta.total, 1);
  assert.equal(page.data[0].title, "Hot soup");
  await expectStatus(400, "GET", "/meal?limit=1&limit=2");
  await expectStatus(200, "DELETE", "/chef/" + id, chef);
});
test("likes, follows, ratings and public profiles reflect the signed-in viewer", async () => {
  const id = await meal();
  const chefId = await account(chef);
  const rating = "/rating/chef/" + chefId;
  await expectStatus(400, "PUT", rating, customer, { score: 6 });
  await expectStatus(400, "PUT", rating, chef, { score: 4 });
  await expectStatus(200, "PUT", rating, customer, { score: 4 });
  await expectStatus(201, "POST", "/like/" + id, customer);
  await expectStatus(400, "POST", "/like/" + id, customer);
  await expectStatus(201, "POST", "/follow/" + chefId, customer);
  const profile = await expectStatus(200, "GET", "/chef/profile/" + chefId, customer);
  assert.equal(profile.data.myRating, 4);
  assert.equal(profile.data.isFollowing, true);
  assert.equal(profile.meals[0].likedByMe, true);
  assert.equal((await expectStatus(200, "GET", "/like", customer)).data[0].likedByMe, true);
  assert.equal((await expectStatus(200, "GET", "/home")).data.meals[0].likedByMe, false);
  assert.equal(
    (await expectStatus(200, "GET", "/chef/profile/" + chefId + "/followers", customer)).data[0]
      .isViewer,
    true,
  );
  await expectStatus(200, "DELETE", "/follow/" + chefId, customer);
  await expectStatus(200, "DELETE", "/like/" + id, customer);
  await expectStatus(200, "DELETE", rating, customer);
});
test("cart groups by chef, merges duplicate meals and prevents changes after checkout", async () => {
  const id = await meal();
  const other = await meal(otherChef, true, 5);
  const cart = "/order/cart";
  await expectStatus(400, "POST", cart, customer, { items: [{ mealId: id, quantity: true }] });
  const added = await expectStatus(201, "POST", cart, customer, {
    items: [{ mealId: id }, { meal_id: id, quantity: 2 }, { mealId: other }],
  });
  assert.equal(added.cartTotal, 35.75);
  assert.equal(added.results, 2);
  const order = added.data.find((o: { total: string }) => Number(o.total) === 30.75);
  const path = "/order/" + order.id;
  const item = path + "/items/" + order.items[0].id;
  assert.equal(order.items[0].quantity, 3);
  await expectStatus(403, "GET", path, otherChef);
  await expectStatus(400, "PATCH", path + "/status", admin, { status: "accepted" });
  await expectStatus(200, "PATCH", item, customer, { quantity: 2 });
  await prisma.meal.update({ where: { id }, data: { price: 10.45 } });
  assert.equal(
    (await expectStatus(200, "GET", "/order/checkout/summary", customer)).checkoutTotal,
    25.9,
  );
  const result = await expectStatus(200, "POST", "/order/checkout", customer, { note: " hello " });
  assert.equal(result.checkoutTotal, 25.9);
  assert.equal(result.data[0].note, "hello");
  await expectStatus(400, "PATCH", item, customer, { quantity: 4 });
  await expectStatus(400, "DELETE", item, customer);
  await expectStatus(409, "DELETE", "/chef/" + id, chef);
  await expectStatus(409, "DELETE", "/user/" + (await account(chef)), admin);
  await expectStatus(409, "DELETE", "/user/" + (await account(customer)), admin);
  await expectStatus(403, "PATCH", path + "/accept", otherChef);
  await expectStatus(400, "PATCH", path + "/deliver", chef);
  await expectStatus(200, "PATCH", path + "/accept", chef);
  await expectStatus(400, "PATCH", path + "/reject", chef, { rejectionReason: "no" });
  await expectStatus(200, "PATCH", path + "/deliver", chef);
  assert.equal(
    (await expectStatus(200, "GET", "/order/chef/previous?limit=2", chef)).meta.total,
    1,
  );
  assert.equal((await expectStatus(200, "GET", "/order/me/current", customer)).results, 1);
});
test("unavailable meals block checkout without partially submitting the cart", async () => {
  const id = await meal();
  const cart = await expectStatus(201, "POST", "/order", customer, { items: [{ mealId: id }] });
  await prisma.meal.update({ where: { id }, data: { mealRequestStatus: "REJECTED" } });
  await expectStatus(409, "POST", "/order/checkout", customer);
  const order = cart.data[0];
  await expectStatus(200, "DELETE", "/order/" + order.id + "/items/" + order.items[0].id, customer);
  assert.equal((await expectStatus(200, "GET", "/order/cart", customer)).results, 0);
});

test("reset links use the configured origin, are single-use, and invalidate previous sessions", async (t) => {
  const token = await signup("CUSTOMER", "reset");
  const email = "reset@example.test";
  const settings = {
    EMAIL_HOST: "smtp.example.test",
    EMAIL_PORT: "587",
    EMAIL_USERNAME: "app@example.test",
    EMAIL_PASSWORD: "test",
    API_BASE_URL: "https://api.example.test",
  };
  for (const [key, value] of Object.entries(settings)) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (old === undefined) delete process.env[key];
      else process.env[key] = old;
    });
  }
  let message = "";
  t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async (mail: { text: string }) => {
      message = mail.text;
    },
  }));
  await expectStatus(200, "POST", "/user/forgetpassword", undefined, { email });
  const path = message.match(
    /https:\/\/api\.example\.test(\/user\/resetpassword\/[a-f0-9]{64})/,
  )?.[1];
  assert.ok(path);
  const body = { password: "reset-password", passwordConfirm: "reset-password" };
  await expectStatus(400, "PATCH", path, undefined, { ...body, password: "short" });
  const reset = await expectStatus(200, "PATCH", path, undefined, body);
  await expectStatus(400, "PATCH", path, undefined, body);
  await expectStatus(401, "GET", "/user/me", token);
  await account(reset.token);
});

test("admin decisions, validation, and legacy paths enforce the same authorization", async () => {
  await expectStatus(401, "GET", "/api/v1/tags");
  await expectStatus(403, "GET", "/admin/chefs", customer);
  await expectStatus(200, "GET", "/admin/chefs?limit=2", admin);
  await expectStatus(200, "GET", "/admin/meals?page=1", admin);
  await expectStatus(200, "GET", "/api/v1/home");
  await expectStatus(400, "GET", "/meal?page=2147483647&limit=5");
  await expectStatus(400, "POST", "/user/signup", undefined, {
    full_name: "Bad",
    email: "bad",
    password: "bad",
  });
  await expectStatus(400, "POST", "/order/cart", customer, { items: [] });
  const id = await meal();
  const added = await expectStatus(201, "POST", "/order/cart", customer, {
    items: [{ mealId: id }],
  });
  const path = "/order/" + added.data[0].id;
  await expectStatus(200, "POST", "/order/checkout", customer);
  await expectStatus(400, "PATCH", path + "/reject", chef, { rejectionReason: " " });
  await expectStatus(200, "PATCH", path + "/reject", chef, { rejectionReason: "Unavailable" });
  await expectStatus(400, "PATCH", path + "/accept", chef);
  await expectStatus(400, "PATCH", path + "/status", admin, { status: "invalid" });
});
