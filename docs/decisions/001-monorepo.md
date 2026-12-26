# 001: Use a monorepo with npm workspaces

- **Status:** accepted
- **Date:** 2026-12-26

## Context

One developer is building a React frontend and an Express backend in 12 weeks. Changes to a feature
often touch both.

## Decision

Keep both apps in one repository, as the npm workspaces `frontend` and `backend`. Do not use extra
monorepo tools such as Nx or Turborepo.

## Consequences

- One install, one lint configuration, and one commit can change both sides of a feature.
- A shared package can be added later as another workspace.
- Both apps share one lockfile, and CI must avoid letting one app depend on the other by accident.
