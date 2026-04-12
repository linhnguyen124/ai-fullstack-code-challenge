# AI Full-Stack Code Challenge

This repo is now split into two clear apps:

- [backend/README.md](/ai-fullstack-code-challenge/backend/README.md) for the Node.js + Express + PostgreSQL API
- [frontend/] for the React + TypeScript UI

## Structure

```text
backend/
docker/
frontend/
docker-compose.yml
```

## Run Everything

Bring up the full stack with one command:

```bash
npm run docker:up
```

This starts:

- Frontend at `http://localhost:5173`
- API at `http://localhost:3000`
- Swagger docs at `http://localhost:3000/api/docs`
- PostgreSQL at `localhost:5432`

The Docker setup runs both frontend and backend in development mode, so changing code in either app triggers auto reload while the containers are running.
On a fresh Docker database, the backend also seeds demo data automatically so the app is ready for review without manual setup.

The backend API is namespaced under `/api` so SPA routes such as `/campaigns` do not conflict with backend endpoints on hard refresh or redeploy.

Stop it with:

```bash
npm run docker:down
```

## Local Dev

- Backend dev: `npm run backend:dev`
- Frontend dev: `npm run frontend:dev`
- Backend tests: `npm run backend:test`
- Backend integration tests: `npm run backend:test:integration`
- Frontend tests: `npm run frontend:test`

## Demo Data

When you start the stack with Docker on a fresh Postgres volume, the app seeds:

- 1 demo user
- 8 demo campaigns across `draft`, `scheduled`, and `sent` states
- multiple `draft` and `scheduled` campaigns so reviewers can try actions without first creating extra data
- sample recipients and delivery stats

Demo login:

- Email: `marketer@example.com`
- Password: `password123`

## Schema Notes

The PostgreSQL schema is implemented with raw SQL migrations in [backend/src/db/migrations/001_init.sql](/ai-fullstack-code-challenge/backend/src/db/migrations/001_init.sql).

I added indexes to support the main access patterns in the app:

- `users.email UNIQUE`: supports registration and login lookups
- `recipients.email UNIQUE`: supports recipient deduplication and upsert behavior
- `campaigns(created_by, created_at DESC)`: supports listing a user’s campaigns in reverse chronological order
- `campaigns(status, scheduled_at)` with a partial condition for scheduled rows: supports scheduled campaign lookups efficiently
- `campaign_recipients(campaign_id, status)`: supports campaign-level delivery stats
- `campaign_recipients(campaign_id, opened_at)` with a partial condition for opened rows: supports opened-count and open-rate queries

The general principle was to index columns used for filtering, ordering, and stats aggregation, while avoiding unnecessary indexes that would add write overhead.

## Frontend Notes

The frontend includes:

- `/login`
- `/campaigns`
- `/campaigns/new`
- `/campaigns/:id`
- `/campaigns/:id/edit`

It uses Redux Toolkit for auth/session state and React Query for campaign data fetching.

The campaign list uses API-backed pagination. The current default page size is `3` campaigns per page, and the API also supports explicit `page` and `page_size` query params.

Authentication is stored in frontend memory state, so refreshing the browser clears the active session and requires signing in again.

The UI also includes lightweight toast feedback for successful actions such as campaign creation, scheduling, sending, and draft deletion, while form-level errors stay close to the relevant interaction.

When the user clicks `Schedule` from the campaign detail page, the current frontend implementation automatically schedules the campaign for 1 hour from now. Timestamps are stored through the API in timezone-safe form, and the frontend displays campaign times in Vietnam timezone (`Asia/Ho_Chi_Minh`). The backend still validates that `scheduled_at` must be a future timestamp.

Large recipient lists on the campaign detail page are windowed so the UI only renders the visible rows plus a small buffer, which keeps scrolling responsive for bigger audiences.

## How I Used Claude Code

### 1. What tasks I delegated to Claude Code

- I used Claude Code as a force multiplier for implementation, while keeping architecture, correctness, and final product decisions under my control. In practice, I delegated bounded engineering tasks such as backend scaffolding, route wiring, SQL repository structure, test setup, and the first pass of the frontend screens.
- I treated it as a fast iteration partner for full-stack delivery. That included generating initial API slices, React page flows, Docker setup, demo seed data, Swagger docs, and supporting assets like the Postman collection and reviewer-facing documentation.
- The work style was intentionally iterative: define a narrow task, generate a first version, inspect the output, then either accept, revise, or redirect. That let me move quickly without giving up ownership of system behavior.
- The highest-value use case was acceleration on implementation breadth. Claude Code helped me cover backend, frontend, testing, dev tooling, and documentation quickly enough that I could spend more time on review, refinement, and challenge-fit.

### 2. Real prompts I used

- Build the backend as a small, reviewable service with explicit SQL, strong separation between routes, services, and repositories, and server-side enforcement for campaign state transitions.
- Add the operational layer that makes the project easy to evaluate end to end, including Dockerized local setup, migrations, seed data, API documentation, and integration tests against a real database.
- Implement the frontend as a practical internal tool with clear campaign workflows, good loading and error handling, and enough polish that the reviewer can understand key product states quickly.

### 3. Where Claude Code was wrong or needed correction

- The most common failure mode was not syntax or compilation, but local optimization without enough global judgment. Claude Code would sometimes produce something technically workable that still needed refinement for clarity, maintainability, or reviewer experience.
- I corrected both structural and behavioral issues during the build. Examples included tightening repository layout, simplifying UI affordances, improving action feedback, refining status presentation, and making backend mutations more atomic and explicit around business rules.
- I also treated generated backend logic as untrusted until reviewed. Database writes, authentication behavior, schedule handling, send-state transitions, and error shapes were all areas where I inspected the implementation directly and then adjusted it where needed.
- On the frontend, I found the most useful review lens was UX rather than syntax. Generated UI often gets to “works” quickly, but still needs a human pass for hierarchy, wording, state communication, and interaction polish.

### 4. What I would not let Claude Code do — and why

- I would not delegate final judgment on architecture, data integrity, or stateful business logic. Those decisions affect the correctness and long-term shape of the system, so they need deliberate human review.
- I would not let AI make unrecoverable repository changes or broad cleanup decisions without inspection first. Fast code generation is useful; fast accidental damage is not.
- I would not accept AI-generated claims about correctness without verification in the critical paths of the app. Authentication, authorization, mutation rules, SQL behavior, and test coverage all required direct validation.
- More broadly, I see AI as strongest when used as a high-speed implementation partner inside a human-controlled loop: prompt, inspect, verify, refine, then ship. That workflow is how I approached this project, and it is the mode I would bring to an AI engineering role.
