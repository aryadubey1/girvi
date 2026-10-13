# Changelog

Newest first. Earlier history is in `git log`.

## 2026-10-13 — One database, photo security, correct totals, daily backups

**One database instead of two.** Demo/test data moved from the separate sandbox database
into a `sandbox` **schema** of the main database. Real data stays untouched in `public`.
- `backend/db.js`: both pools use the same DB. The sandbox pool sets `search_path=sandbox`.
- `backend/scripts/setupSandboxSchema.js` (new): idempotently clones `public`'s tables
  (own sequences and FKs, migration log copied), verifies the structure matches, and seeds demo data on first creation.
- `backend/package.json`: `migrate:up` now migrates `public`, sets up `sandbox`, then migrates `sandbox`.
  New scripts: `setup:sandbox`, `seed:sandbox`, `backup`.
- `.github/workflows/deploy.yml`: same steps on the VPS. **Removed the hardcoded sandbox DB password.**
- `backend/createUser.js`: optional third argument `prod|sandbox`.

**Photos protected.** `/uploads` was public. `backend/uploadsRoutes.js` (new) now requires
login and only serves files referenced by the logged-in account's own data. Path traversal
is refused.

**Correct totals.**
- Root cause: payments were split using interest accrued up to *today* even when back-dated,
  over-allocating to interest. `backend/allocatePayment.js` (new) splits as of the payment
  date (`buildLoanLedger` gained an optional `asOfDate`, default unchanged) and rejects
  payments above the amount due, before the loan date, or on deleted loans.
  Used by `paymentRoutes.js` and `seedSandbox.js`.
- `GET /customers` now ignores loans with a balance ≤ 0, like the dashboard. Customer balances
  add up exactly to "Total out on loan".

**Deleted loans** are excluded from the SMS reminder total (`customers/[id]/page.js`) and the
PDF statement (`pdfRoutes.js`).

**Daily backups.** `backend/scripts/backup.sh` (new): `pg_dump` of the whole DB plus a photos
tarball, keeping 14 days. Cron runs it at 02:30 (installed by deploy), and deploy also runs it before migrating.

Other: `CORS_ORIGIN` env var (default unchanged), `.gitattributes` (LF for `.sh`),
`.claude/launch.json` for local preview. Docs updated throughout.

Verification (local):
- The sandbox schema was created and seeded (750 customers / 1,476 loans / 4,661 payments).
  A re-run is a no-op. `public` data was unchanged (16 customers / 34 loans).
- The demo data has 0 overpaid loans. Sandbox sequences and FKs are separate. A sandbox session cannot see `users`.
- 24 API checks passed: both logins, isolation, customer balances == dashboard for every year
  filter, photo 401/200/404, cross-account photo 404, traversal attempts 404, overpayment / early date /
  deleted-loan payments rejected, an exact payoff closes the loan, a back-dated split stays valid, the PDF works.
- Browser: year filter on dashboard and customer page, reminder total = loan cards, owner's photo loads.
- `backup.sh` produced a valid dump (7 tables) and a photos archive. ESLint shows nothing new.

## 2026-10-13 — Loan-year filter + project documentation

**Client request:** filter loan data year-wise.

Behaviour:
- New "Loan year" dropdown with a **Calendar / Financial (Apr–Mar)** toggle on the
  dashboard and on each customer page. The default "All years" keeps the old behaviour.
- Dashboard: stat cards, customer list balances, top borrowers and recent payments cover
  only loans whose `loan_date` falls in the selected year. Lower cards show "This month"
  or "Loans of <year>".
- Customer page: shows only that customer's loans from the selected year, with "Showing N of M" and "Show all".

Files:
- `backend/loanYearFilter.js` (new): `?year=&yearType=` parser/validator
- `backend/dashboardRoutes.js`: optional filter on `/dashboard`; new `GET /loan-years`
- `backend/customerRoutes.js`: optional filter on `GET /customers`
- `frontend/app/_components/LoanYearFilter.js` (new): shared dropdown + helpers
- `frontend/app/page.js`: dashboard filter state, refetching, labels
- `frontend/app/customers/[id]/page.js`: client-side loan filtering

Docs: added `README.md`, `CLAUDE.md`, `docs/*`. Updated the path note in `RUNNING_LOCALLY.md`.

Verification (local sandbox DB, ~1,500 customers):
- Unfiltered `/dashboard` and `/customers` responses are **byte-identical** to the previous code.
- For both calendar and FY, the per-year totals add up exactly to the unfiltered totals
  (total out, interest out, principal given, principal/interest received, customer balances).
- Invalid params → 400. A year with no loans → empty list and zero totals.
- `eslint`: no new problems. `next build`: succeeds.
- Browser click-through done later the same day (see the entry above).
- No schema change and no migration.
