# Architecture

## Overview

WellTrack is a monorepo with two npm workspaces:

- `frontend/`: React, TypeScript and Vite
- `backend/`: Node.js, Express and TypeScript with PostgreSQL and Prisma

It will be deployed as one service: Express serves the API and the built React app.

## Database

PostgreSQL runs locally from `docker-compose.yml`. Prisma 7 manages the schema and migrations
(`backend/prisma/`). The client is generated into `backend/src/generated/`, which is not committed.
Code imports the shared client from `backend/src/shared/db/prisma.ts`. Prisma 8 changes the schema
format and migration commands, so upgrading is a separate decision.

## Boundaries

- The two packages talk only through HTTP. Neither imports files from the other.
- The backend enforces security and business rules: ownership, value ranges, habit types and day
  grouping. Frontend checks are only for user comfort.
- Each app has its own types for now. If keeping them in sync becomes a problem, add
  `packages/shared` with Zod schemas.

## Organisation

Code is organised by business domain, not by file type. Create a folder when you add its first file.

### Backend (`backend/src/`)

| Path | Contents |
|---|---|
| `app.ts`, `server.ts` | Build the Express app; start listening |
| `config/` | Environment variables |
| `middlewares/` | Authentication, errors, validation, rate limits |
| `modules/` | `auth`, `users`, `symptoms`, `moods`, `medications`, `habits`, `insights`, `export` |
| `shared/` | `db`, `email`, `errors` |

Each domain module owns its logs. A module usually has `*.routes.ts` (HTTP), `*.service.ts`
(business rules and database queries), `*.schemas.ts` (validation) and tests next to the code.
`insights` and `export` may read other domains' tables through Prisma, but do not write to them.
Account deletion uses database cascades.

### Frontend (`frontend/src/`)

| Path | Contents |
|---|---|
| `app/` | Router, providers, protected routes |
| `components/` | Shared `ui` and `layout` components |
| `features/` | Domains (`auth`, `symptoms`, `moods`, `medications`, `habits`) and screens (`dashboard`, `history`, `trends`, `settings`) |
| `lib/` | API client, date and timezone helpers |

Screen features may use domain features. Domain features do not import each other.

## Tests

Unit and API tests sit next to the code in each package. End-to-end tests go in `e2e/` (T32).
