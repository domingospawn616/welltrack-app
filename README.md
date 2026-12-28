# WellTrack

A health journal for people with chronic health conditions: log symptoms, moods, medications and
habits, then view trends.

## Requirements

- Node.js 22.18 or newer
- Docker or Podman, with Compose

## Getting started

```bash
npm install
cp backend/.env.example backend/.env
npm run db:up          # start PostgreSQL
npm run db:migrate     # apply migrations
npm run db:seed        # add the default symptoms and habits
npm run dev:backend    # http://localhost:3000/api/health
npm run dev:frontend   # http://localhost:5173 (in a second terminal; /api is proxied to port 3000)
```

Stop the database with `npm run db:down`. Your data is kept in a volume.

## Production

| Script | What it does |
|---|---|
| `npm run build` | Builds the frontend and backend |
| `npm run db:deploy` | Applies migrations and adds the default symptoms and habits |
| `npm start` | Starts the server, which serves the API and the built web app |

See [Deployment](docs/deployment.md). GitHub Actions runs all checks on every pull request.

## Environment variables

Set these in `backend/.env`.

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_SECRET` | yes | Signs access tokens; at least 32 characters |
| `PORT` | no | Backend port, default `3000` |
| `NODE_ENV` | no | `development` (default), `test` or `production` |
| `APP_URL` | in production | Address of the web app, used in email links; default `http://localhost:5173` |
| `RESEND_API_KEY` | in production | Sends email through Resend. Without it, development prints emails in the terminal |
| `EMAIL_FROM` | with the API key | Sender address |
| `TEST_DATABASE_URL` | no | Test database; its name must end in `_test` |

## Checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm test               # needs the database running
npm run build
```

## Documentation

- [Requirements](docs/requirements.md)
- [Task list and progress](docs/tasks.md)
- [Architecture](docs/architecture.md)
- [API reference](docs/api.md)
- [Deployment](docs/deployment.md)
- [Decision records](docs/decisions/)
