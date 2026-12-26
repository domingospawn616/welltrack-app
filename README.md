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
npm run dev:frontend   # http://localhost:5173 (in a second terminal)
```

Stop the database with `npm run db:down`. Your data is kept in a volume.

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
- [Decision records](docs/decisions/)
