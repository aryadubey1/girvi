# Girvi — Om Shivam Jewellers Loan Ledger

A private web app used by **Om Shivam Jewellers (Bhopal)** to run their *girvi*
business: lending money against pledged gold/silver jewellery. Shop staff use it
to record customers and loans, take payments, and see how much is owed. Interest
is calculated automatically.

This is a **live production app that has been delivered to the client**. Treat
every change as a change to the client's real business records.

## Features

- Internal-only portal with exactly two logins: the shop owner (real data) and one
  testing account (demo data). There's no signup and no customer logins. Both kinds of data live in
  **one database**: real data in the `public` schema, demo data in the `sandbox` schema.
- Dashboard: total out on loan, outstanding interest, and customers with a balance.
  It also shows principal given, principal received and interest received, with a
  **loan-year filter** (calendar or financial year). Plus top borrowers and recent
  payments.
- Customer list with search and current balances (filterable by loan year).
- Customer profile with identity fields (Aadhar, PAN, email), photo, and all loans.
- Loans can be created with gold/silver details (weight, purity, rate, value),
  photos, notes and a due date. Loans can be edited (with an edit history) and
  soft-deleted.
- Loans on the customer page can be filtered by the year they were taken.
- Payment recording. Payments are split into interest and principal automatically.
- A month-by-month ledger for each loan, with yearly compounding.
- PDF account statement (Puppeteer), plus an SMS reminder link with the total due
  (deleted loans excluded).
- Photos are only served to a logged-in account, and only from that account's own data.
- Daily automatic backup of the database and photos on the VPS.

## Repository layout

```
backend/    Express 5 API + PostgreSQL (port 3001)
frontend/   Next.js 16 App Router UI (port 3000)
docs/       Detailed project documentation (start at docs/README.md)
.github/    GitHub Actions: auto-deploy to VPS on push to main
```

## Quick start

```bash
npm install && npm install --prefix backend && npm install --prefix frontend
npm run dev        # starts backend (3001) and frontend (3000) together
```

You need PostgreSQL and the env files described in
[docs/SETUP_AND_DEPLOYMENT.md](docs/SETUP_AND_DEPLOYMENT.md).

## Documentation

| Doc | What it covers |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Handover guide for AI assistants and new developers: read this first |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, structure, data flow, design decisions |
| [docs/DATABASE.md](docs/DATABASE.md) | Tables, columns, relationships, migrations |
| [docs/API.md](docs/API.md) | Every HTTP endpoint |
| [docs/BUSINESS_LOGIC.md](docs/BUSINESS_LOGIC.md) | Interest, ledger, payment allocation, loan status, year filter |
| [docs/SETUP_AND_DEPLOYMENT.md](docs/SETUP_AND_DEPLOYMENT.md) | Env vars, install, run, build, deploy |
| [docs/STATUS.md](docs/STATUS.md) | Current state, known issues, pending work |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Change history |
| [ACCOUNTS.md](ACCOUNTS.md) | Creating users, resetting passwords, sandbox accounts |
| [MIGRATIONS.md](MIGRATIONS.md) | How schema changes are made and applied |
| [RUNNING_LOCALLY.md](RUNNING_LOCALLY.md) | Running the app on a dev machine |
