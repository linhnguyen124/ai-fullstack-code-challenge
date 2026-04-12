# Backend

This folder contains Part 1 of the challenge: the Node.js + Express + PostgreSQL API for the Mini Campaign Manager.

## Stack

- Node.js + Express
- PostgreSQL via `pg`
- Raw SQL migrations
- JWT auth with `jsonwebtoken`
- Input validation with `zod`
- Tests with `vitest`

## Structure

```text
backend/
  postman/
  src/
    config/
    db/
      migrations/
    lib/
    middleware/
    modules/
      auth/
      campaigns/
  tests/
    integration/
```

## Setup

1. Copy `.env.example` to `.env`
2. Set `DATABASE_URL` and `JWT_SECRET`
3. Install dependencies:

```bash
npm install
```

4. Run migrations:

```bash
npm run migrate
```

5. Start the server:

```bash
npm run dev
```

Swagger docs:

- `http://localhost:3000/api/docs`
- raw OpenAPI JSON: `http://localhost:3000/api/docs/openapi.json`

## API Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/campaigns`
  - supports `page`, `page_size`, and optional `status` query params
- `POST /api/campaigns`
- `GET /api/campaigns/:id`
- `PATCH /api/campaigns/:id`
- `DELETE /api/campaigns/:id`
- `POST /api/campaigns/:id/schedule`
- `POST /api/campaigns/:id/send`
- `GET /api/campaigns/:id/stats`

## Notes

- The `users` table includes `password_hash` to support authentication.
- Campaign updates and deletes are limited to `draft` campaigns.
- `scheduled_at` must be a future timestamp.
- The current frontend schedule action sends a default timestamp of 1 hour from now rather than asking the user to pick a datetime.
- The API stores timezone-safe timestamps, and the frontend currently renders campaign times in Vietnam timezone (`Asia/Ho_Chi_Minh`).
- `open_rate` is calculated as `opened / sent * 100`.
- `send_rate` is calculated as `sent / total * 100`.
- Indexes are included for campaign ownership/listing, scheduled sends, and recipient stats queries.

## Tests

Unit tests:

- non-draft campaigns cannot be edited
- scheduling must use a future timestamp
- sent campaigns cannot be sent again

Run them with:

```bash
npm test
```

Integration tests use a real PostgreSQL database and exercise the HTTP API end to end.

1. Copy `.env.test.example` to `.env.test` if you want a custom test database URL
2. Start PostgreSQL locally or via Docker
3. Run:

```bash
DATABASE_URL_TEST=postgres://postgres:postgres@localhost:5432/mini_campaign_manager_test npm run test:integration
```

Integration coverage includes:

- register/login and authenticated campaign creation
- draft scheduling rules
- send flow and stats calculation against real database rows
- draft-only update/delete enforcement
- sent campaigns cannot be sent twice
- scheduled campaigns keep `scheduled_at` after send

## Postman

Import the Postman collection:

- [postman/Mini_Campaign_Manager.postman_collection.json](/ai-fullstack-code-challenge/backend/postman/Mini_Campaign_Manager.postman_collection.json)

Set `token` after login and `campaignId` after creating a campaign.
