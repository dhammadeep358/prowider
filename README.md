# Prowider lead distribution
Next.js (App Router), PostgreSQL, `pg`.

## Run locally (Node 20.6+)
    npm install
    cp .env.example .env    # fill in the three values
    npm run db:setup        # tables, 3 services, 8 providers, rules (safe to rerun)
    npm run dev

## Deploy (Vercel + Neon)
1. Create a Neon Postgres database and copy its pooled connection string.
2. Put it in `.env` and run `npm run db:setup`.
3. Push to GitHub, import the repo in Vercel, add DATABASE_URL, WEBHOOK_SECRET, TEST_KEY, deploy.

## API
| Route | Body | Result |
|---|---|---|
| POST /api/leads | name, phone, city, serviceId, description | 201, 400, 409 duplicate |
| GET /api/dashboard | | providers with quota and leads |
| POST /api/subscribe | providerId | pending paymentId |
| POST /api/webhook/payment-success | eventId, paymentId, type (payment.success or payment.failed); header x-signature | 200, 400, 401, 404 |
| POST /api/test | action, providerId; header x-test-key | test tool results |

## Database
services, providers (quota, used, period, rotation position), service_rules (mandatory or rotating), leads (unique phone+service), assignments (primary key lead+provider), notifications (email outbox), payments, payment_events (unique event id).

## Distribution and concurrency
Lead insert and allocation run in one transaction holding a Postgres advisory lock, so allocations are serialized across server instances. Mandatory providers go first; remaining slots go to the eligible providers assigned least recently (persisted). If three cannot be assigned, none are: the lead stays pending with a reason. Unique keys and `CHECK (used <= quota)` back this at database level. Monthly usage resets on the first change in a new month (Asia/Kolkata).

## Webhook security
HMAC-SHA256 of the raw body, compared in constant time. The event id is a primary key and only a pending payment can change state, so replays and second events cannot reset quota again. Activation happens only here.

## Failures
Notifications are written in the same transaction as assignments and sent after commit. Retry updates the existing row and never creates an assignment. Email sending is simulated.

## Assumptions and limits
Updates use 3-second polling. Search and pagination run in the browser. The dashboard is public, as the brief asks for a common test view. Provider 1 is mandatory for Services 1 and 3, so it fills quickly and later leads become pending by design.
