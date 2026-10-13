# Architecture

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.3 (App Router), React 19.2 with React Compiler, Tailwind CSS 4 |
| Backend | Node.js, Express 5, `express-session` (cookie sessions), `multer` (uploads), `bcrypt` |
| Database | PostgreSQL via `pg`; schema managed by `node-pg-migrate` |
| PDF | Puppeteer (headless Chrome renders an HTML statement to A4 PDF) |
| Hosting | Single VPS, processes run under `pm2` (`girvi-backend`, `girvi-frontend`) |
| CI/CD | GitHub Actions: on push to `main`, SSH into the VPS, pull, install, migrate, restart |

## Structure

```
package.json                 root: `npm run dev` runs backend + frontend via concurrently
backend/
  index.js                   Express app: JSON, CORS, session, static /uploads, route mounting (port 3001)
  db.js                      one DB; prodPool (public schema) + sandboxPool (search_path=sandbox); DATE columns as strings
  requireAuth.js             session guard; sets req.db to the user's pool (prod or sandbox)
  authRoutes.js              login / logout / check-auth / change-password (users table is always in prod DB)
  customerRoutes.js          customer CRUD; list with balances (optional loan-year filter); detail with loans+ledger
  loanRoutes.js              create / edit (with history) / soft-delete loans; loan photos
  paymentRoutes.js           record a payment (uses allocatePayment; rejects overpayment)
  allocatePayment.js         interest-first split as of the payment date; shared with seedSandbox.js
  uploadsRoutes.js           serves /uploads photos only to a logged-in account that owns them
  dashboardRoutes.js         dashboard aggregates (optional loan-year filter); /loan-years
  loanYearFilter.js          parses ?year=&yearType= into a date range
  pdfRoutes.js               customer statement PDF (shop details hardcoded at top)
  buildLoanLedger.js         THE interest engine: builds a loan's event ledger and final balance
  interestCalculator.js      legacy simple-interest helper; not used any more
  createUser.js / resetPassword.js   CLI account tools (see ACCOUNTS.md)
  seedSandbox.js             fills the sandbox schema with fake customers/loans/payments
  scripts/setupSandboxSchema.js   creates the sandbox schema by cloning public's tables (idempotent)
  scripts/backup.sh          daily pg_dump + photos backup (cron on VPS)
  scratch_*.js               ad-hoc dev scripts, not part of the app
  migrations/                node-pg-migrate migrations (SQL + JS)
  uploads/                   customer & jewellery photos (gitignored)
frontend/app/
  layout.js                  shell with shop header/logo
  page.js                    login form, or dashboard + customer list (with loan-year filter)
  customers/new/page.js      add customer
  customers/[id]/page.js     customer profile, loans (year filter), ledger, payments, edit history, photos
  loans/new/page.js          new loan with customer picker (or create customer inline)
  change-password/page.js    change own password
  _components/LoanYearFilter.js   shared year dropdown + calendar/FY toggle
```

## Request flow

1. The browser loads the Next.js page (all pages are client components).
2. The page calls `NEXT_PUBLIC_API_URL/api/...` with `credentials: 'include'`, so the
   session cookie is sent.
3. `requireAuth` checks `req.session.authenticated` and sets `req.db` to `prodPool`
   or `sandboxPool` from `req.session.dbTarget` (copied from `users.db_target` at login).
4. The route runs SQL on `req.db`. Balances are **never trusted from stored columns**:
   they are recomputed with `buildLoanLedger(loan, payments)` on every read.

## Key design decisions

- **One database, two schemas.** Real data lives in `public`, demo/test data in `sandbox`
  (identical tables). The sandbox pool connects with `search_path=sandbox`, so the same
  unqualified SQL runs against either one, and a sandbox session cannot see `public` tables at all.
  The `users` table exists only in `public`. (Until Oct 2026 these were two separate databases.)
- **Ledger computed on read.** `loans.outstanding_principal` / `interest_shortfall` are
  only updated when a payment is recorded (refreshed from the full ledger). They are used as a cheap "is this loan still
  active?" pre-filter, while the displayed amounts come from `buildLoanLedger`.
- **Soft delete for loans** (`is_deleted`), **hard delete for customers** (removes
  their loans, payments and photos).
- **No signup and no password recovery UI.** Accounts are created on the server via CLI.
- **Loan-year filter** is done in SQL on `loans.loan_date` for the dashboard and customer
  list, and on the client for the customer page (that page already loads all of the customer's loans).
