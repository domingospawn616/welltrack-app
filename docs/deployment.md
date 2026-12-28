# Deployment (Railway)

One service serves both the API and the web app, with a PostgreSQL database next to it.

Railway's `railway.json` is deprecated, so these settings are entered in the Railway dashboard.

## First deployment

1. Create a project at [railway.com](https://railway.com) from this GitHub repository, branch `main`.
2. Add a PostgreSQL database to the same project.
3. In the app service, set:

   | Setting | Value |
   |---|---|
   | Build command | `npm run build` |
   | Pre-deploy command | `npm run db:deploy` |
   | Start command | `npm start` |
   | Healthcheck path | `/api/health` |

4. Add the variables:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
   | `JWT_SECRET` | a new random value: `openssl rand -base64 48` |
   | `APP_URL` | the service's public address, starting with `https://` |

5. Generate a public domain for the service, then deploy.
6. Check that `https://<your-domain>/api/health` answers `{"status":"ok"}`.

The Node version comes from `.nvmrc`. If Railway offers to wait for CI before deploying, turn it on.

## Not set up yet

- **Email:** without `RESEND_API_KEY` and `EMAIL_FROM`, password reset emails are not sent (T36).
- **Backups and error monitoring** (T36).
