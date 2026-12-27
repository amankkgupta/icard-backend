# iCard backend

A TypeScript and Express API that stores users in Neon Postgres with Drizzle ORM.

## Local setup

Use Node.js 22.18 or newer. In the Neon console, create or select a project and
use **Connect** to copy the connection string for the database and branch you
want to use.

```sh
npm ci
cp .env.example .env
openssl rand -hex 32
```

Set `DATABASE_URL` to the Neon connection string in `.env` and set `JWT_SECRET`
to the generated value. Apply the migrations, then start the app.

```sh
npm run db:migrate
npm run dev
```

| Setting | Value |
| --- | --- |
| `DATABASE_URL` | Required. Neon Postgres connection string. |
| `JWT_SECRET` | Required. Use a random secret and keep it consistent across server restarts. |
| `PORT` | Optional. Defaults to `3000`. |
| `CORS_ORIGIN` | Optional. Set to your frontend's origin, for example `http://localhost:5173`. Defaults to `*`. |

Variables set by your shell or hosting platform take precedence over `.env`.

## Database migrations

After changing the [Drizzle schema](src/db/schema.ts), run
`npm run db:generate`, review and commit the new migration and its metadata in
`db/`, then run `npm run db:migrate` against the target database before starting
the updated app. The first migration also works on databases initialized with
the previous SQL setup and preserves existing users.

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
Both routes also work under `/api/auth`.

## Compiled build

```sh
npm run typecheck
npm run build
npm start
```

## iCard checkout with PhonePe

Apply the database migrations with `npm run db:migrate` on your Neon test branch.
Order amounts in API responses and database records are in rupees.

Use `PHONEPE_ENV=sandbox` with your PhonePe Client ID, Client Secret, and Client
Version. Set `CHECKOUT_RETURN_URL` to the frontend result page, such as
`https://your-site.example/checkout/result`. Register the public HTTPS URL
`/api/v1/payments/phonepe/webhook` in the PhonePe dashboard for
`checkout.order.completed` and `checkout.order.failed`. Choose SHA as the
webhook authentication method and set the matching username and password in the
backend environment.

1. Sign in and use the JWT as a bearer token for the next three requests.
2. Call `POST /api/v1/orders/create-order` with
   `{ "product_name": "iCard", "amount": 499 }`. Both fields are required.
   Send `amount` in rupees with a minimum of ₹1 and up to two decimal places.
   Checkout uses the amount saved on the order.
3. Call `POST /api/v1/payments/phonepe/checkout` with `{ "orderId": "<id>" }`.
   Redirect the browser to the returned `checkoutUrl`. On `202`, retry
   checkout with the same order ID to look up the active attempt.
4. The result page reads `paymentId` from the return URL and polls
   `GET /api/v1/payments/:paymentId`. Use `COMPLETED` to display simulated
   success. The server logs `Payment successful` after persisting confirmation.

The backend verifies PhonePe's webhook credentials, matches the order and amount,
and updates the payment and order. While a payment is pending, the status
endpoint checks PhonePe directly so the result page can recover from a missed
webhook. Poll every few seconds while the result page is open. Once PhonePe
confirms a failed attempt, checkout can be retried for the same order.

After sandbox UAT, configure production credentials and webhook settings and set
`PHONEPE_ENV=production`.
