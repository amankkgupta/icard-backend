# iCard backend

A TypeScript and Express API for signup and login. Users are stored in memory and
disappear when the server restarts.

## Local setup

Use Node.js 22.18 or newer. Node.js 24 LTS is recommended.

```sh
npm ci
cp .env.example .env
openssl rand -hex 32
```

Paste the generated value after `JWT_SECRET=` in `.env`, then start the server.

```sh
npm run dev
```

`npm run dev` runs the TypeScript source and restarts when it changes.

| Setting | Value |
| --- | --- |
| `JWT_SECRET` | Required. Use a random secret and keep it consistent across server restarts. |
| `PORT` | Optional. Defaults to `3000`. |
| `CORS_ORIGIN` | Optional. Set it to your frontend's origin, for example `http://localhost:5173`, to restrict browser requests. Defaults to `*`. |

Node loads `.env` when present. Environment variables set by your shell or hosting
platform take precedence. The current in-memory store needs no database credentials.

## Compiled build

```sh
npm run typecheck
npm run build
npm start
```

`npm run build` compiles `src/` into `dist/`. Install dev dependencies in the
build environment so the TypeScript compiler is available.

## Try signup

```sh
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"name":"Aman","email":"aman@example.com","password":"secret123"}'
```

The response contains the user's public details and a JWT that expires after one
hour. Try the same email again to see a `409` response.

Log in with `POST /api/v1/auth/login` and a JSON body containing `email` and
`password`. Both endpoints are also available under `/api/auth`.

## Where each step lives

1. `src/server.ts` creates the Express app and mounts the auth routes.
2. `src/routes/auth.routes.ts` connects the URL to validation and the controller.
3. `src/middlewares/auth.middleware.ts` checks the input.
4. `src/controllers/auth.controller.ts` sends the HTTP response.
5. `src/services/auth.service.ts` hashes passwords and signs tokens.
6. `src/models/user.model.ts` stores users in memory and enforces unique emails.

Express 5 passes errors thrown by async controllers to the error handler in `src/server.ts`.
