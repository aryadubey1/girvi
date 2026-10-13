# Business Logic

All interest maths lives in `backend/buildLoanLedger.js`. Changing it changes every
customer's balance, so get client sign-off first.

## Interest model

- `interest_rate` is **percent per month** (e.g. `2` = 2% per month).
- **First month upfront:** at disbursement, one month of interest
  (`principal × rate%`) is immediately owed.
- **Daily accrual after day 30:** from day 30 after `loan_date` onwards, interest accrues
  daily at `principal × (rate% / 30)` on the *running* principal. This uses a 30-day month,
  a rule confirmed with the client.
- **Yearly compounding:** every 360 days from `loan_date`, any unpaid interest is added to
  principal and interest owed resets to 0. A payment on the same date is applied *before*
  compounding.
- Amounts are rounded to paise (2 dp) at each step. (`POST /loans` stores the initial cached
  `interest_shortfall` rounded to whole rupees; the ledger itself uses 2 dp.)

## Ledger

`buildLoanLedger(loan, payments)` replays events in date order: disbursement, each
payment, each 360-day compounding. It then appends a "Today" summary row for active
loans. It returns the rows plus `rows.finalState = { outstandingPrincipal, interestShortfall, totalOwed }`.
The source of truth is `original_principal` + each payment's stored
`interest_component` / `principal_component`. The cached loan columns are **not** used for balances.

## Payments

`POST /payments` uses `allocatePayment.js`:

- It computes the loan's balance **as of the payment date**, using only payments on or before
  that date (`buildLoanLedger(loan, payments, asOfDate)`). A back-dated payment is therefore
  not charged interest that hadn't accrued yet. Before Oct 2026 the split used interest up to
  *today*, which over-allocated to interest and could push loans negative.
- It allocates **interest first, then principal**. The split is stored on the payment row.
- It **rejects** a payment larger than the amount due on that date, a date before the loan
  date, and payments on deleted loans.
- Afterwards the cached loan columns are refreshed from the full ledger.

`seedSandbox.js` uses the same `allocatePayment`, so the demo data follows the same rules.

## Loan status (customer page)

Checked in priority order: **Deleted** (`is_deleted`), then **Closed** (`total_owed ≤ 0`),
then **Overdue** (`due_date` < today), else **Active**.

For the dashboard and customer list, a loan is "active" when it is not deleted and the
cached `outstanding_principal + interest_shortfall > 0`. **Both** then only count loans whose
ledger `totalOwed > 0`, so an overpaid loan (from older data) can't reduce a customer's
balance, and the sum of customer balances equals the dashboard's "Total out on loan".

**SMS reminder** total = sum of `total_owed` over the customer's loans that are not deleted
and still owe money. The button is hidden when there are none. The **PDF statement** lists
only non-deleted loans.

## Gold / silver valuation

`value = weight (g) × purity% / 100 × rate (₹/g)`. This is computed in the frontend and
stored. Purity is mandatory if any other field for that metal is given (enforced on create).

## Loan-year filter (client request, Oct 2026)

- A loan belongs to a year according to its **`loan_date`** (when the money was lent).
- **Calendar year** Y: 1 Jan Y – 31 Dec Y.
  **Financial year** "FY Y-(Y+1)": 1 Apr Y – 31 Mar Y+1 (Indian FY). It is identified by its start year Y.
- Default is **All years** (identical to the previous behaviour). Switching between
  Calendar and Financial resets the selection to All years.
- **Dashboard** (`frontend/app/page.js`): the dropdown re-queries `/api/dashboard` and
  `/api/customers`. Stat cards, customer list balances, top borrowers and recent
  payments then cover only loans taken in the selected year. The four lower cards switch from
  "This month" to "Loans of <year>" (lifetime figures for that year's loans).
  Year options come from `/api/loan-years`.
- **Customer page** (`frontend/app/customers/[id]/page.js`): filters the already-loaded
  loans on the client. Options are the years in which *this* customer has loans
  (soft-deleted loans included, since the page shows them). **Send Reminder** and
  **Download Statement** still cover all of the customer's loans.
- Shared helpers: `frontend/app/_components/LoanYearFilter.js` (`loanYearOf`,
  `formatLoanYear`) and `backend/loanYearFilter.js` (`parseLoanYearFilter`).
