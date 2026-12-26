# WellTrack

A health journal for people with chronic health conditions: log symptoms, moods, medications and
habits, then view trends.

## Requirements

- Node.js 22.13 or newer

## Getting started

```bash
npm install
cp backend/.env.example backend/.env
npm run dev:backend    # http://localhost:3000/api/health
npm run dev:frontend   # http://localhost:5173 (in a second terminal)
```

## Checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm run build
```

## Documentation

- [Requirements](docs/requirements.md)
- [Task list and progress](docs/tasks.md)
- [Architecture](docs/architecture.md)
- [Decision records](docs/decisions/)
