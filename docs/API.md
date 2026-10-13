# API

Base URL: `NEXT_PUBLIC_API_URL` (local: `http://localhost:3001`). All routes are under
`/api` and require a session cookie unless marked *public*. Errors are returned as
`{ "error": "message" }`. Unauthenticated requests get `401 { "error": "Not authenticated" }`.

## Auth (`authRoutes.js`)

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/api/login` *public* | `{ username, password }` | `{ success, username, dbTarget }`; sets the session |
| POST | `/api/logout` *public* | — | `{ success }` |
| GET | `/api/check-auth` *public* | — | `{ authenticated, username, dbTarget }` |
| POST | `/api/change-password` | `{ currentPassword, newPassword }` (≥ 6 chars) | `{ success }` / 401 if current is wrong |

## Customers (`customerRoutes.js`)

| Method | Path | Notes |
|---|---|---|
| POST | `/api/customers` | multipart: `name, phone, address, aadhar_number?, pan_number?, email?`, file `photo?`. Validates phone (10 digits), Aadhar (12), PAN, email. → 201 customer row |
| GET | `/api/customers` | All customers with `current_balance` (sum of ledger `totalOwed` over active loans that still owe money, so never negative), sorted by balance desc. **Optional loan-year filter** (see below): only customers with a non-deleted loan in that year, and the balance counts only those loans. |
| GET | `/api/customers/:id` | Customer + `loans[]` (**includes soft-deleted loans**, newest first). Each loan has `payments`, `photos`, `history`, `ledger` and computed `outstanding_principal`, `interest_shortfall`, `total_owed`. |
| PUT | `/api/customers/:id` | JSON: same fields as create (no photo). |
| DELETE | `/api/customers/:id` | **Hard delete** of the customer, their loans, payments and loan photos (transaction). |
| GET | `/api/customers/:id/pdf` | (`pdfRoutes.js`) PDF statement of the customer's **non-deleted** loans with ledgers. 400 if there are none. |

## Loans (`loanRoutes.js`)

| Method | Path | Notes |
|---|---|---|
| POST | `/api/loans` | multipart: `customer_id, original_principal, interest_rate, loan_date, due_date` (required), `notes?`, gold/silver fields (purity is required if any other gold/silver field is set), files `photos[]` (≤ 10). → 201 loan + `ledger`. |
| PUT | `/api/loans/:id` | JSON partial update of `original_principal, interest_rate, loan_date, due_date, notes`, gold/silver fields. Writes one `loan_history` row per changed field. Does **not** recompute the cached `outstanding_principal`. |
| DELETE | `/api/loans/:id` | Soft delete (`is_deleted = true`). |
| POST | `/api/loans/:id/photos` | multipart `photos[]` → 201 inserted rows |
| DELETE | `/api/loans/:loanId/photos/:photoId` | removes the DB row (the file stays on disk) |

## Payments (`paymentRoutes.js`)

| Method | Path | Notes |
|---|---|---|
| POST | `/api/payments` | JSON `{ loan_id, amount_paid, payment_date }`. Splits interest-first against the balance **as of `payment_date`** (`allocatePayment.js`), inserts the payment, and refreshes the cached loan columns from the ledger. → 201 payment row. **400** if: amount ≤ 0, date missing or before `loan_date`, loan is deleted, or amount > amount due on that date (message includes the amount due). |

## Dashboard (`dashboardRoutes.js`)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/dashboard` | `{ total_out, total_interest_out, principal_given_month, principal_received_month, interest_received_month, active_customers, top_borrowers[5], recent_payments[8] }`. **Optional loan-year filter.** |
| GET | `/api/loan-years` | `{ calendar: [2026, 2025, …], fy: [2026, 2025, …] }`: years (descending) that have at least one non-deleted loan. `fy` values are the FY start year. |

### Loan-year filter parameters

Accepted by `GET /api/customers` and `GET /api/dashboard`:

| Param | Values | Default |
|---|---|---|
| `year` | 4-digit year, or `all` / omitted = no filter | no filter |
| `yearType` | `calendar` (Jan–Dec) or `fy` (Apr–Mar; `year` = start year) | `calendar` |

Invalid values → `400 { error }`. With no `year`, the response is identical to the pre-filter behaviour.

Dashboard field meaning **changes** when a year is selected:

| Field | No filter | With `year` |
|---|---|---|
| `total_out`, `total_interest_out`, `active_customers`, `top_borrowers` | all active loans | active loans taken in that year |
| `principal_given_month` | loans dated this calendar month | total principal of loans taken in that year |
| `principal_received_month`, `interest_received_month` | payments dated this month | all payments ever made on loans taken in that year |
| `recent_payments` | latest 8 payments | latest 8 payments on loans taken in that year |

(The field names keep the `_month` suffix for backward compatibility.)

## Non-API

| Path | Notes |
|---|---|
| `GET /` | health text, public |
| `GET /test-db` | public; runs `SELECT NOW()` on the prod DB |
| `GET /uploads/<path>` | (`uploadsRoutes.js`) photo file. **Requires login** (401). Served only if a `customers.photo_path` or `loan_photos.photo_path` in the logged-in account's schema matches, otherwise 404, so the testing account can't open the owner's photos. Paths that escape the folder are refused. |
