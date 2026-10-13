# Current Status

_Last updated: 2026-10-13_

## Delivered features

Internal-only portal with two accounts: the shop owner (real data) and one testing account
(demo data). Both kinds of data live in one database, in separate schemas. Dashboard with a
loan-year filter (calendar / financial year). Customer CRUD with identity fields and photo.
Loans with gold/silver details, photos, due dates, editing with history, and soft delete.
Payments with interest-first allocation as of the payment date, with no overpayment allowed.
Per-loan ledger with yearly compounding. PDF statements and SMS reminder link (both exclude
deleted loans). Photos only for logged-in owners of the data. Daily backups. Demo-data seeding.

The client has not started using the app yet, so production holds no real customer data.

## Pending / to do after the Oct 2026 deploy

- **On the VPS, after the first deploy:**
  - create or reset the two accounts (commands in ACCOUNTS.md)
  - check that `~/girvi-backups/` has a `.dump` file and that `crontab -l` shows `girvi-daily-backup`
  - open a photo URL in a private/incognito window: it must say "Not authenticated". If it shows
    the photo, nginx is serving `/uploads` straight from disk and must instead proxy it to the backend.
- **Off-server backups:** backups currently stay on the VPS. Copy `~/girvi-backups/` somewhere
  else as well (VPS provider snapshots, or a nightly `rclone`/`scp` to cloud storage).
- **Rotate the sandbox DB password.** It used to be hardcoded in `.github/workflows/deploy.yml`
  and is still visible in git history. Then drop the old, unused `girvi_db_sandbox` database on
  the VPS and `girvi_app_sandbox` locally (`DROP DATABASE`, which is irreversible, so it is left to the owner).
- Remove the unused `SANDBOX_DB_*` lines from `backend/.env` (local and VPS).
- Confirm the shop phone number in `backend/pdfRoutes.js` (`9876543210` looks like a placeholder).

## Known issues (not fixed)

Security / data handling:
1. `girvi_backup.dump` is committed to git. If it contains real customer data, remove it from
   the repo. Removing it from history is a destructive rewrite, so the owner needs to decide.
2. `/test-db` is public (it only returns the DB server time).
3. `express-session` uses the default in-memory store (everyone is logged out on each
   `pm2 restart`/deploy). The cookie has no `secure` flag.

Correctness:
4. Data recorded **before** Oct 2026 may still contain overpaid loans (negative balance). They
   no longer affect any totals and show as "Closed". Local dev data has one (−₹21,250).
5. A back-dated payment inserted **before** existing later payments does not re-split those
   later payments.
6. `PUT /loans/:id` does not recompute cached `outstanding_principal`/`interest_shortfall`
   and skips the purity / due-date validation that create enforces.
7. The customer page shows `total_owed` unrounded (e.g. `₹193681.16999999998` in rare cases).
8. `GET /customers/:id` and the PDF route make 3–4 queries per loan (N+1).
9. `loan_history.changed_by` is never filled in.

Housekeeping:
10. `backend/interestCalculator.js` is unused. `backend/scratch_*.js` are ad-hoc scripts
    (`scratch_test.js` is broken: it treats the `db.js` export as a pool).
11. Pre-existing ESLint error `react-hooks/set-state-in-effect` in
    `frontend/app/customers/[id]/page.js` (gold/silver value effect).
12. No automated tests.
13. A stray row `1790233006605_add-loan-history-table` exists in the **local** `pgmigrations`
    table with no matching file. It is harmless (migrations run fine).
