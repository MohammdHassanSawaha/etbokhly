# Backend

## Run with Docker Compose

Docker and the Docker Compose plugin must be installed. From this directory, optionally copy `.env.example` to `.env` and set your values, then run:

```sh
docker compose up --build
```

Compose starts PostgreSQL, waits for it to become healthy, applies Prisma migrations, and starts the API on <http://localhost:4000>. Set `BACKEND_PORT` in `.env` to use a different host port. PostgreSQL data is kept in the `postgres_data` volume.

The default database credentials and `JWT_SECRET` are for local development only. Replace them before exposing the service. Cloudinary and email settings are optional for features that use those integrations.

Stop the services with `docker compose down`. To also delete the local database volume, run `docker compose down --volumes`.
