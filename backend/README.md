# Etbokhly backend

## Run the Docker Hub image

The [Etbokhly API on Docker Hub](https://hub.docker.com/r/mohammadhassansawaha/etbokhly-backend/tags) runs on port 4000. The image contains the TypeScript API and generated Prisma Client. Supply the database and application credentials at runtime.

Release `1.1.0` targets `linux/amd64`. To pin this exact build, use `mohammadhassansawaha/etbokhly-backend@sha256:4d56e172326dc0168d48c1e972900b3012339ab612db30ed58bb297ff8a0eaf6` in place of the tagged image.

1. From `backend/`, copy `.env.example` to `.env` if you do not already have one.
2. Set `DATABASE_URL` to a PostgreSQL host reachable from the container and set a private `JWT_SECRET`. Inside the container, `localhost` points to the container itself. Set `API_BASE_URL` to the external API origin for password resets.
3. Use a database with the project migrations applied. For a new database, run `npm ci` and `npx prisma migrate deploy` from the backend source directory with the intended database configured.

Start the API on local port 4001 with Docker. The container listens on port 4000 internally. To use the frontend's default API address, substitute `127.0.0.1:4000:4000` when host port 4000 is free and update the health URL accordingly.

```sh
docker pull mohammadhassansawaha/etbokhly-backend:1.1.0
docker run --detach --init --name etbokhly-api-1-1-0 \
  --env-file .env --env PORT=4000 \
  --publish 127.0.0.1:4001:4000 \
  mohammadhassansawaha/etbokhly-backend:1.1.0
curl -fsS http://127.0.0.1:4001/health
```

Wait for `{"status":"ok"}` from the liveness endpoint. It checks the HTTP process only. Verify a database read separately.

```sh
curl -fsS --max-time 20 'http://127.0.0.1:4001/meal?limit=1'
```

If the health check succeeds but the meal request times out, check that PostgreSQL is running and that both the host and container can reach the database address and port in `DATABASE_URL`. Recreate the container after changing `.env` so it receives the updated settings.

Use `docker logs etbokhly-api-1-1-0` to inspect startup and `docker stop etbokhly-api-1-1-0` to free port 4001. Restart the same container with `docker start etbokhly-api-1-1-0`.

### Docker Compose

Run these commands from `backend/` with port 4000 free and the same `.env` settings.

```sh
docker compose pull api
docker compose up -d --no-build --wait api
docker compose ps
```

Compose starts only the API. Stop it with `docker compose down`. To build from local source, use `docker compose up -d --build --wait api`. The build generates Prisma Client, checks TypeScript and runs integration tests against a temporary in-memory database.

## Run locally

Use Node.js 22.12+ or 24, npm and PostgreSQL. From `backend/`, create a local `.env` from `.env.example` if needed. Set `DATABASE_URL` and a private `JWT_SECRET`. Set `API_BASE_URL` to the external API origin for password reset links.

```sh
npm ci
npx prisma generate
npm run format:check
npm run typecheck
npm test
```

Run `npm run format` to apply Prettier and Prisma formatting. Generated files, dependencies, the lockfile and migrations are excluded.

The tests run migrations in a temporary in-memory PostgreSQL database using PGlite. They open loopback ports for the database and Express. Email delivery is mocked. No deployed database or external account is needed.

For a new local database, apply the migrations with `npx prisma migrate deploy`, then run `npm run dev`. The API listens on port 4000 by default. Check `GET /health` for liveness.

To create an administrator, supply `ADMIN_EMAIL` and `ADMIN_PASSWORD` for `npm run admin:create`. Existing accounts keep their roles and passwords. The script will refuse to promote an existing non-admin user.

## Architecture

`script.ts` starts the HTTP server. `app.ts` registers routes and error handling. Each feature in `modules/` owns its routes, controllers, services and database queries. Controllers call the shared `endpoint` helper to parse request inputs with Zod before they reach a service. Complex schemas live alongside the feature. Common IDs, pagination and upload rules live in `utils/`.

| Path                          | Purpose                                                   |
| ----------------------------- | --------------------------------------------------------- |
| `/user`                       | Authentication, profiles and chef applications            |
| `/admin`                      | Review chef applications and meal requests                |
| `/chef`                       | Public profiles, chef uploads, meal submissions and edits |
| `/meal`, `/home`              | Browse approved meals, search and filter                  |
| `/tag`, `/mealtag`            | Tags and meal associations                                |
| `/like`, `/follow`, `/rating` | Social actions                                            |
| `/order`                      | Carts, checkout, order history and status transitions     |

The legacy aliases `/api/v1/users`, `/api/v1/meals`, `/api/v1/tags` and `/api/v1/home` share the same handlers. The frontend rewrites `/api/*` to the backend root.

Send `Authorization: Bearer <token>` for protected endpoints. For paginated lists, supply `page` or `limit` to receive `meta` alongside `data`. Zod validation failures return HTTP 400 with a `message` and an `issues` array. Each issue includes a field path such as `body.email` and a message. Missing or invalid authentication returns HTTP 401.

Signed-in users can list tags with `GET /tag` or read one with `GET /tag/:id`. Admins can create and rename tags via `POST /tag` and `PATCH /tag/:id` with a body such as `{"name":"Lunch"}`. Deleting a tag with `DELETE /tag/:id` removes its meal associations.

See [the logic review](REVIEW.md) for behavior changes and remaining decisions.
