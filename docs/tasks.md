# WellTrack implementation task list

## Context
`docs/requirements.md` describes WellTrack (React + Express + PostgreSQL, 12 weeks, 50 beta users). This turns the spec into an ordered task list for an intermediate developer: each task is about 0.5 to 2 days and has a "Done when" check.

## How to track
- Mark a task in its checkbox: `[ ]` to do, `[x]` done. Tick it only when its "Done when" check passes.
- For a task you have started or are stuck on, add `(in progress)` or `(blocked: reason)` after its title.
- After ticking, update the progress table and add a line to the log.

## Progress
| Phase | Weeks | Tasks | Done | Milestone |
|---|---|---|---|---|
| 1. Backend | 1-3 | T01-T15 | 14 / 15 | API tested and deployed |
| 2. Frontend foundation | 4-6 | T16-T23 | 3 / 8 | Users can log all four types |
| 3. Full features | 7-9 | T24-T31 | 0 / 8 | History, trends, settings and export work |
| 4. Polish and launch | 10-12 | T32-T38 | 0 / 7 | Beta users onboarded |
| **Total** | | | **17 / 38** | |

## Gaps in the spec, with the defaults used below
| Gap | Default |
|---|---|
| `is_active` on a shared system symptom or habit would hide it for every user | Add `HiddenSymptom` and `HiddenHabit` tables per user |
| `MedicationLog` has no `logged_at`, needed for backfill, history and the index | Add `logged_at` |
| No storage for refresh or reset tokens | Add `RefreshToken` and `PasswordResetToken` tables, storing hashes only |
| Deleting a custom item or medication that has logs | Set `is_active = false` and keep the logs |
| No email provider named | Resend, behind a small `sendEmail()` wrapper |
| Hosting TBD | Railway, with Express serving the built React app (one origin, simpler cookies) |

## Phase 1: Backend (weeks 1-3)

### Week 1

- [x] **T01** Set up repo with `frontend/` and `backend/`, TypeScript in both, ESLint, Prettier, `.env.example`
  - Done when: Both apps start locally
- [x] **T02** Run PostgreSQL with Docker Compose and connect Prisma
  - Done when: `prisma migrate dev` succeeds
- [x] **T03** Write the Prisma schema, including the additions above and `(user_id, logged_at)` indexes
  - Done when: Migration applies to an empty database
- [x] **T04** Seed the 11 symptoms and 5 habits
  - Done when: Running the seed twice creates no duplicates
- [x] **T05** Express base: routing, Zod validation, central error handler, Vitest + Supertest on a test database
  - Done when: A sample request test passes; bad input returns 400

### Week 2

- [x] **T06** Register and login with bcrypt
  - Done when: Duplicate email is rejected; hash is never returned
- [x] **T07** JWT access token, rotating refresh token in an httpOnly cookie, refresh, logout, auth middleware, rate limits
  - Done when: A logged-out or reused refresh token fails
- [x] **T08** Forgot and reset password
  - Done when: Link expires, works once, and reveals nothing about whether an email exists
- [x] **T09** `GET`, `PATCH`, `DELETE /api/users/me`
  - Done when: Deleting removes all of that user's rows

### Week 3

- [x] **T10** Symptom and habit endpoints, including hide and unhide
  - Done when: Users see system items plus their own only
- [x] **T11** Medication endpoints
  - Done when: CRUD tests pass
- [x] **T12** Symptom log and mood log endpoints with date filters; pagination on symptom logs
  - Done when: Ranges (1-10, 1-5) are enforced
- [x] **T13** Medication log and habit log endpoints
  - Done when: Habit value must match its `tracking_type`
- [x] **T14** Ownership tests across every `:id` route and every referenced id
  - Done when: User A cannot read, change or log against user B's data
- [ ] **T15** Deploy a bare version to Railway with CI running tests (blocked: needs a Railway project; see `docs/deployment.md`)
  - Done when: A public HTTPS URL answers a health check

## Phase 2: Frontend foundation (weeks 4-6)

### Week 4

- [x] **T16** Vite + React + Tailwind, teal and sage theme, routing, app layout
  - Done when: Layout works at phone width
- [x] **T17** API client with automatic token refresh, plus TanStack Query
  - Done when: An expired access token is renewed without logging the user out
- [x] **T18** Register, login, forgot and reset pages; protected routes
  - Done when: Full auth flow works in the browser

### Week 5

- [ ] **T19** Shared controls: large rating buttons, date-time picker, notes field, modal, toast
  - Done when: Usable by keyboard and by touch
- [ ] **T20** Timezone utilities: store UTC, group and display in the user's timezone
  - Done when: Unit tests cover midnight and daylight saving changes
- [ ] **T21** Symptom and mood log forms
  - Done when: Saving defaults to now; past dates work

### Week 6

- [ ] **T22** Medication and habit log forms
  - Done when: Each habit type shows the right input
- [ ] **T23** Dashboard: date, today's entries, quick-add, days logged this week
  - Done when: A new entry appears without a reload

## Phase 3: Full features (weeks 7-9)

### Week 7

- [ ] **T24** History grouped by day, with type filter and load more
  - Done when: All four log types appear in the right day
- [ ] **T25** Edit and delete from History, with delete confirmation
  - Done when: Changes show on Dashboard and History

### Week 8

- [ ] **T26** `GET /api/insights/trends` aggregating by the user's local day
  - Done when: Tests cover 7, 30, 90 days and empty data
- [ ] **T27** Trend charts (Recharts): symptom severity, mood, energy, stress; date range picker
  - Done when: Missing days show as gaps, not zero
- [ ] **T28** Calendar heatmap
  - Done when: Colour reflects number of entries per day

### Week 9

- [ ] **T29** Settings: profile, delete account, logout
  - Done when: Timezone change updates day grouping
- [ ] **T30** Settings: manage symptoms, habits, medications
  - Done when: Hidden items leave the log forms but stay in history
- [ ] **T31** CSV export endpoint and button
  - Done when: Opens in a spreadsheet; notes with commas or a leading `=` are safe

## Phase 4: Polish and launch (weeks 10-12)

### Week 10

- [ ] **T32** Playwright tests: register, log, view history, export
  - Done when: Pass in CI
- [ ] **T33** Mobile and accessibility pass, loading, empty and error states
  - Done when: Every screen checked on a real phone

### Week 11

- [ ] **T34** Performance check with a year of generated data
  - Done when: History and trends load in under 1 second
- [ ] **T35** Security pass: headers, rate limits, dependency audit, no health data in server logs
  - Done when: No high-severity findings open
- [ ] **T36** Production setup: email domain, database backups, error monitoring
  - Done when: A backup has been restored once

### Week 12

- [ ] **T37** Privacy notice and consent at signup (this is health data)
  - Done when: Shown before the account is created
- [ ] **T38** Invite beta users and set up a feedback channel
  - Done when: First users can register and log

## If time permits
In this order: onboarding flow, daily reminder emails, PDF export, correlation insights.

## Out of scope
Mobile apps, wearables, sharing with doctors or family, offline mode.

## Progress log
| Date | Task | Notes |
|---|---|---|
| 2026-12-26 | T01 | npm workspaces; typecheck, lint, format and build pass; both apps start |
| 2026-12-26 | T02 | PostgreSQL 18 in Compose; Prisma 7; migrate and a test query succeed |
| 2026-12-26 | T03 | Initial migration applies to an empty database |
| 2026-12-26 | T04 | Seed run twice: 11 symptoms, 5 habits, no duplicates |
| 2026-12-26 | T05 | Sample request tests pass; bad input returns 400 |
| 2026-12-26 | T06 | Duplicate email rejected; hash never returned |
| 2026-12-26 | T07 | Logged-out and reused refresh tokens fail |
| 2026-12-26 | T08 | Link expires and works once; same answer for unknown emails. Reset page is T18 |
| 2026-12-26 | T09 | Deleting an account leaves no rows in any table; needs the password |
| 2026-12-26 | T16 | Layout works at 360px with no horizontal scroll |
| 2026-12-26 | T17 | Invalid access token renewed in the browser, including two tabs at once |
| 2026-12-26 | T18 | Register, login, logout, forgot and reset work in Chrome |
| 2026-12-28 | T10 | Users see built-in items plus their own only |
| 2026-12-28 | T11 | CRUD tests pass |
| 2026-12-28 | T12 | Ranges enforced; day filters follow the user's timezone |
| 2026-12-28 | T13 | Habit value must match its tracking type, on create and update |
| 2026-12-28 | T14 | User A cannot read, change or log against user B's data |
