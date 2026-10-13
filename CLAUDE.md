# CLAUDE.md — AI / New-Developer Handover

Read this file first. It is the entry point for any AI assistant or developer
picking up this project in a fresh session.

## What this is

**Girvi** is a loan ledger for **Om Shivam Jewellers** (Bhopal, India). The shop
lends money against pledged gold and silver jewellery (*girvi*). The app is
**live in production and owned by the client**. Real customers' identity data
(Aadhar, PAN) and money balances live in the production database.

It is **internal-only**: exactly two accounts, the shop owner (`db_target = 'prod'`)
and one testing account for us (`db_target = 'sandbox'`). Do **not** add signup,
roles, customer logins or any other user-management system.

## Read in this order

1. [README.md](README.md): features and layout
2. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): stack, structure, request flow
3. [docs/BUSINESS_LOGIC.md](docs/BUSINESS_LOGIC.md): interest/ledger rules (**read before touching money code**)
4. [docs/DATABASE.md](docs/DATABASE.md) and [docs/API.md](docs/API.md)
5. [docs/STATUS.md](docs/STATUS.md): known issues and pending work
6. [docs/CHANGELOG.md](docs/CHANGELOG.md): what changed recently
7. Code hot spots: `backend/buildLoanLedger.js` (all interest maths),
   `backend/customerRoutes.js`, `backend/dashboardRoutes.js`,
   `frontend/app/page.js` (dashboard), `frontend/app/customers/[id]/page.js`

## Hard constraints

- **Never deploy, push, or run migrations against the VPS without explicit approval.**
  Pushing to `main` auto-deploys to production (`.github/workflows/deploy.yml`) and
  runs migrations on both the prod and sandbox DBs.
- **Never put secrets in code or docs.** Env var *names* are documented, values are not.
- **Schema changes go through node-pg-migrate only** (see [MIGRATIONS.md](MIGRATIONS.md)).
  Never edit an applied migration; add a new one.
- **Do not change interest/ledger behaviour without client confirmation.** The rules in
  `buildLoanLedger.js` (upfront first month, 30-day month, 360-day compounding) were
  agreed with the client.
- **Keep the default (unfiltered) behaviour of existing endpoints byte-identical** when
  adding options. The New Loan page and the dashboard both depend on `GET /api/customers`.
- **One database, two schemas:** real data in `public`, demo data in `sandbox`
  (`backend/db.js` picks the schema via each pool's `search_path`). Test with the sandbox
  account, never with real customer data. New migrations must use **unqualified** table
  names so they apply to both schemas (see MIGRATIONS.md).
- **Money rules:** payments are split as of their own date and can't exceed the amount
  due (`backend/allocatePayment.js`). Balances only count loans with money still owed. Deleted
  loans are excluded from the reminder and the PDF.
- **Photos** are served by `backend/uploadsRoutes.js` (login and ownership check), not as static files.
- `frontend/AGENTS.md` / `frontend/CLAUDE.md` are auto-written by `next dev`. This is
  Next.js **16**, so check `frontend/node_modules/next/dist/docs/` before using any Next API.

## Conventions

- Backend: CommonJS, one Express router per domain (`*Routes.js`), raw SQL via `pg`
  with `$n` parameters (never string-interpolate user input). The DB pool comes from
  `req.db` (set by `requireAuth`). Errors are logged with `console.error` and returned
  as `{ error: '<message>' }` with 400/404/500.
- Multi-step writes use `client.query('BEGIN'/'COMMIT'/'ROLLBACK')` with `req.db.connect()`.
- Frontend: client components only (`'use client'`), `fetch` with `credentials: 'include'`
  against `process.env.NEXT_PUBLIC_API_URL`, Tailwind utility classes with the stone/amber
  palette (`#A16207` primary, `#292524` text, `#78716C` muted). No state library.
  Shared UI lives in `frontend/app/_components/` (underscore = not a route).
- Postgres `DATE` values come back as `'YYYY-MM-DD'` strings (type parser in `backend/db.js`).
  Code relies on this, so do not convert them to `Date` objects.

## Verifying changes

There is no automated test suite. Use:

```bash
cd frontend && npx eslint app      # baseline: 1 pre-existing error (set-state-in-effect in customers/[id]/page.js), 6 <img> warnings
cd frontend && npx next build      # must compile
```

Locally, port 3000 may be taken by another project. `.claude/launch.json` runs the
backend on 3001 with `CORS_ORIGIN=http://localhost:3002` and the frontend on 3002.

For backend logic, write a throwaway script outside the repo that mounts the router
with `req.db = sandboxPool` and compares output with the previous version (`git show HEAD:<file>`).
That approach was used to verify the loan-year filter (see CHANGELOG).
