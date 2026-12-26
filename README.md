# iCard backend

A TypeScript and Express API that stores users in Neon Postgres.

## Local setup

Use Node.js 22.18 or newer. In the Neon console, create or select a project and
run [the users migration](db/001_create_users.sql) in its SQL Editor. Use **Connect**
to copy the connection string for the same database and branch.

```sh
npm ci
cp .env.example .env
openssl rand -hex 32
```

Set `DATABASE_URL` to the Neon connection string in `.env` and set `JWT_SECRET`
to the generated value. Then run `npm run dev`.

| Setting | Value |
| --- | --- |
| `DATABASE_URL` | Required. Neon Postgres connection string. |
| `JWT_SECRET` | Required. Use a random secret and keep it consistent across server restarts. |
| `PORT` | Optional. Defaults to `3000`. |
| `CORS_ORIGIN` | Optional. Set to your frontend's origin, for example `http://localhost:5173`. Defaults to `*`. |

Variables set by your shell or hosting platform take precedence over `.env`.

## Sign in

```sh
curl -X POST http://localhost:3000/api/v1/auth/signin \
  -H 'Content-Type: application/json' \
  -d '{"email":"aman@example.com","password":"secret123"}'
```

Sign-in returns the public user and a JWT that expires after one hour. The first
request for an email creates the user and returns `201`. Subsequent requests
return `200` if the password matches or `401` if it is incorrect. The
`users.password` column stores a bcrypt hash.

`POST /api/v1/auth/signup` still accepts `name`, `email` and `password`.
`POST /api/v1/auth/login` signs in existing users. All three routes also work
under `/api/auth`.

## Compiled build

```sh
npm run typecheck
npm run build
npm start
```
