# Database

PostgreSQL. The schema is defined by the migrations in `backend/migrations/`; the
baseline is `1757500000000_baseline.sql`.

**One database** (local `girvi_app`, VPS `girvi_db`) with two schemas:

| Schema | Contents | Used by |
|---|---|---|
| `public` | real business data + `users` + `pgmigrations` | the shop owner's account (`db_target = 'prod'`) |
| `sandbox` | the same data tables with demo data + its own `pgmigrations` | the testing account (`db_target = 'sandbox'`) |

`sandbox` was created by `backend/scripts/setupSandboxSchema.js`, which clones `public`'s
tables with their own sequences and foreign keys. `npm run migrate:up` keeps both schemas
up to date (see [MIGRATIONS.md](../MIGRATIONS.md)). The old separate sandbox databases
(`girvi_app_sandbox` / `girvi_db_sandbox`) are no longer used.

## Tables

### `customers`
| Column | Type | Notes |
|---|---|---|
| id | serial PK | |
| name | varchar(255) NOT NULL | |
| phone | varchar(20) | validated as 10 digits by the API |
| address | text | |
| photo_path | text | relative path under `uploads/customers/` (forward or back slashes, depending on the OS that saved it) |
| aadhar_number | varchar(12) | 12 digits, optional |
| pan_number | varchar(10) | `ABCDE1234F`, optional |
| email | varchar(255) | optional |
| created_at | timestamp | default now() |

### `loans`
| Column | Type | Notes |
|---|---|---|
| id | serial PK | |
| customer_id | int FK → customers.id | |
| original_principal | numeric(12,2) | amount lent; the ledger starts from this |
| outstanding_principal | numeric(12,2) | **cached**: set at creation, refreshed from the ledger by `POST /payments` |
| interest_shortfall | numeric(12,2) default 0 | **cached** unpaid interest as of the last payment; initial = one month's interest |
| interest_rate | numeric(5,2) | **% per month** |
| loan_date | date NOT NULL | disbursement date; **the field the loan-year filter uses** |
| due_date | date NOT NULL | drives the "Overdue" badge |
| notes | text | |
| gold_weight / gold_rate / gold_purity / gold_value | numeric | grams, ₹/g, %, ₹ (value = weight × purity/100 × rate, computed in UI) |
| silver_weight / silver_rate / silver_purity / silver_value | numeric | same for silver |
| is_deleted | boolean default false | soft delete |
| created_at | timestamp | used to order loans on the customer page (newest first) |

### `payments`
| Column | Type | Notes |
|---|---|---|
| id | serial PK | |
| loan_id | int FK → loans.id | |
| payment_date | date | |
| amount_paid | numeric(12,2) | |
| interest_component / principal_component | numeric(12,2) | split decided at the time the payment is recorded |
| created_at | timestamp | |

### `loan_photos`
`id`, `loan_id` FK → loans, `photo_path` (under `uploads/loans/`), `created_at`.

### `loan_history`
Audit log of loan edits: `id`, `loan_id` FK → loans **ON DELETE CASCADE** (indexed),
`field_name`, `old_value`, `new_value`, `changed_at`, `changed_by` (column exists but is not populated yet).

### `users` (prod DB only)
`id`, `username` UNIQUE, `password_hash` (bcrypt), `created_at`,
`db_target` (`'prod'` | `'sandbox'`, CHECK constraint, default `'prod'`).

## Relationships

```
customers 1──* loans 1──* payments
                    1──* loan_photos
                    1──* loan_history
users  (independent; db_target picks which DB the session reads)
```

## Loan-related query patterns

- **Active loan** (dashboard, customer list): `is_deleted = false AND (outstanding_principal + interest_shortfall) > 0`.
- **Loan year** (calendar): `loan_date >= 'Y-01-01' AND loan_date < 'Y+1-01-01'`.
- **Loan year** (Indian FY Y-(Y+1)): `loan_date >= 'Y-04-01' AND loan_date < 'Y+1-04-01'`.
- **FY of a date in SQL:** `EXTRACT(YEAR FROM loan_date - INTERVAL '3 months')`.
- There is no index on `loans.loan_date`. Data volumes are small (sandbox seed ≈ 1,500
  customers / ~3,000 loans) and queries are fast. Add an index via a migration if this grows a lot.
