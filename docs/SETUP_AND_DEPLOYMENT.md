# Setup & Deployment

## Prerequisites

- Node.js (developed on v22) and npm
- PostgreSQL with one database (`girvi_app` locally). Real data goes in schema `public`, demo data in schema `sandbox`.
  The DB user needs permission to create schemas (the database owner has it).
- Chrome for Puppeteer (installed automatically by `npm install`; on the VPS, deploy runs
  `npx puppeteer browsers install chrome`)

## Environment variables

Never commit real values. `.env*` files are gitignored.

`backend/.env`

| Name | Purpose |
|---|---|
| `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME` | the database connection (both schemas); also used by `scripts/backup.sh` |
| `SESSION_SECRET` | `express-session` signing secret |
| `DATABASE_URL` | the same database as a connection string, used by `node-pg-migrate` |
| `CORS_ORIGIN` | optional; the frontend origin allowed to call the API (default `http://localhost:3000`) |

The old `SANDBOX_DB_*` variables are no longer read and can be removed from `.env`.

`frontend/.env.local`

| Name | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | backend base URL, e.g. `http://localhost:3001` |

## Install & run locally

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
cd backend
npm run migrate:up          # migrates public, creates the sandbox schema, migrates sandbox
npm run seed:sandbox        # demo data for the testing account (first time only)
cd ..
npm run dev                 # backend :3001 + frontend :3000
```

Create the two accounts with `node backend/createUser.js <user> <password> prod|sandbox`.
For accounts, see [ACCOUNTS.md](../ACCOUNTS.md). For schema changes, see [MIGRATIONS.md](../MIGRATIONS.md).

The backend allows browser requests from `CORS_ORIGIN` (default `http://localhost:3000`).

## Checks

```bash
cd frontend && npx eslint app
cd frontend && npx next build
```

There is no automated test suite (`backend` `npm test` is a placeholder).

## Deployment (production)

**Automatic on every push to `main`** (`.github/workflows/deploy.yml`). The workflow SSHes
into the VPS (`/var/www/girvi`) and then:

1. `git pull origin main`
2. backend: `npm install --production`, then a **safety backup** (`scripts/backup.sh`), then
   migrate `public`, then create the `sandbox` schema if missing (`setupSandboxSchema.js --seed-if-created`;
   it seeds demo data the first time only), then migrate `sandbox`. After that it (re)installs the
   daily backup cron job, installs Puppeteer Chrome, and runs `pm2 restart girvi-backend`.
3. frontend: `npm install` → `npm run build` → `pm2 restart girvi-frontend`

## Backups

`backend/scripts/backup.sh` writes to `~/girvi-backups/` on the VPS:

- `girvi_db_<date>_<time>.dump`: the whole database (both schemas, `pg_dump -Fc`)
- `girvi_uploads_<date>_<time>.tar.gz`: all photos

It runs **daily at 02:30 server time** (cron entry tagged `girvi-daily-backup`, installed by deploy)
and before every deploy. Backups older than 14 days are deleted. The log is `~/girvi-backups/backup.log`.

```bash
crontab -l                                   # see the job
bash /var/www/girvi/backend/scripts/backup.sh  # run one now
pg_restore --clean --if-exists --no-owner -d girvi_db ~/girvi-backups/girvi_db_<stamp>.dump   # restore DB
tar -xzf ~/girvi-backups/girvi_uploads_<stamp>.tar.gz -C /var/www/girvi/backend                 # restore photos
```

These backups are stored on the same VPS, so they protect against mistakes and bad deploys
but **not** against losing the server. Copy them off the server too (see STATUS.md).

GitHub secrets used: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PORT`.
So **merging or pushing to `main` is a production release.** Get approval first.
