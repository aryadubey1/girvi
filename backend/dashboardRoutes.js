const express = require('express');
const router = express.Router();
const parseLoanYearFilter = require('./loanYearFilter');

// Years that have at least one (non-deleted) loan, for the loan-year filter dropdowns.
// `fy` holds the starting year of each Indian financial year (Apr–Mar), e.g. 2025 = FY 2025-26.
router.get('/loan-years', async (req, res) => {
  try {
    const result = await req.db.query(
      `SELECT DISTINCT
         EXTRACT(YEAR FROM loan_date)::int AS calendar_year,
         EXTRACT(YEAR FROM loan_date - INTERVAL '3 months')::int AS fy_year
       FROM loans
       WHERE is_deleted = false`
    );

    const desc = (a, b) => b - a;
    const calendar = [...new Set(result.rows.map(r => r.calendar_year))].sort(desc);
    const fy = [...new Set(result.rows.map(r => r.fy_year))].sort(desc);

    res.json({ calendar, fy });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch loan years' });
  }
});

router.get('/dashboard', async (req, res) => {
  const { range, error } = parseLoanYearFilter(req.query);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const buildLoanLedger = require('./buildLoanLedger');

    // With a loan-year filter, every figure is limited to loans whose loan_date
    // falls in that year. Without one, the original (unfiltered / this-month) queries run.
    const yearParams = range ? [range.start, range.end] : [];
    const loanYearClause = range ? 'AND loan_date >= $1 AND loan_date < $2' : '';
    const aliasedLoanYearClause = range ? 'AND l.loan_date >= $1 AND l.loan_date < $2' : '';

    const activeLoansResult = await req.db.query(
      `SELECT l.*, c.name as customer_name 
       FROM loans l 
       JOIN customers c ON c.id = l.customer_id 
       WHERE l.is_deleted = false AND (l.outstanding_principal + l.interest_shortfall) > 0
       ${aliasedLoanYearClause}`,
      yearParams
    );
    const activeLoans = activeLoansResult.rows;

    let principalGivenResult, principalReceivedResult, interestReceivedResult;

    if (range) {
      principalGivenResult = await req.db.query(
        `SELECT COALESCE(SUM(original_principal), 0) as total
         FROM loans
         WHERE is_deleted = false ${loanYearClause}`,
        yearParams
      );

      principalReceivedResult = await req.db.query(
        `SELECT COALESCE(SUM(p.principal_component), 0) as total
         FROM payments p
         JOIN loans l ON l.id = p.loan_id
         WHERE true ${aliasedLoanYearClause}`,
        yearParams
      );

      interestReceivedResult = await req.db.query(
        `SELECT COALESCE(SUM(p.interest_component), 0) as total
         FROM payments p
         JOIN loans l ON l.id = p.loan_id
         WHERE true ${aliasedLoanYearClause}`,
        yearParams
      );
    } else {
      principalGivenResult = await req.db.query(
        `SELECT COALESCE(SUM(original_principal), 0) as total
         FROM loans
         WHERE loan_date >= date_trunc('month', CURRENT_DATE) AND is_deleted = false`
      );

      principalReceivedResult = await req.db.query(
        `SELECT COALESCE(SUM(principal_component), 0) as total
         FROM payments
         WHERE payment_date >= date_trunc('month', CURRENT_DATE)`
      );

      interestReceivedResult = await req.db.query(
        `SELECT COALESCE(SUM(interest_component), 0) as total
         FROM payments
         WHERE payment_date >= date_trunc('month', CURRENT_DATE)`
      );
    }

    const paymentsResult = await req.db.query(
      `SELECT * FROM payments 
       WHERE loan_id IN (SELECT id FROM loans WHERE is_deleted = false AND (outstanding_principal + interest_shortfall) > 0 ${loanYearClause}) 
       ORDER BY payment_date ASC`,
      yearParams
    );
    const allPayments = paymentsResult.rows;

    const paymentsByLoanId = {};
    for (const p of allPayments) {
      if (!paymentsByLoanId[p.loan_id]) paymentsByLoanId[p.loan_id] = [];
      paymentsByLoanId[p.loan_id].push(p);
    }

    let totalOut = 0;
    let totalInterestOut = 0;
    const activeCustomersSet = new Set();
    const borrowerTotals = {};

    for (const loan of activeLoans) {
      const payments = paymentsByLoanId[loan.id] || [];
      const ledger = buildLoanLedger(loan, payments);
      const totalOwed = ledger.finalState.totalOwed;
      const interestShortfall = ledger.finalState.interestShortfall;
      
      if (totalOwed > 0) {
        totalOut += totalOwed;
        totalInterestOut += interestShortfall;
        activeCustomersSet.add(loan.customer_id);
        
        if (!borrowerTotals[loan.customer_id]) {
          borrowerTotals[loan.customer_id] = { id: loan.customer_id, name: loan.customer_name, total_owed: 0 };
        }
        borrowerTotals[loan.customer_id].total_owed += totalOwed;
      }
    }

    const topBorrowers = Object.values(borrowerTotals)
      .sort((a, b) => b.total_owed - a.total_owed)
      .slice(0, 5);

    const recentPaymentsResult = await req.db.query(
      `SELECT p.id, p.amount_paid, p.payment_date, c.name as customer_name, c.id as customer_id
       FROM payments p
       JOIN loans l ON l.id = p.loan_id
       JOIN customers c ON c.id = l.customer_id
       WHERE true ${aliasedLoanYearClause}
       ORDER BY p.payment_date DESC, p.id DESC
       LIMIT 8`,
      yearParams
    );

    res.json({
      total_out: totalOut,
      total_interest_out: totalInterestOut,
      principal_given_month: principalGivenResult.rows[0].total,
      principal_received_month: principalReceivedResult.rows[0].total,
      interest_received_month: interestReceivedResult.rows[0].total,
      active_customers: activeCustomersSet.size,
      top_borrowers: topBorrowers,
      recent_payments: recentPaymentsResult.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

module.exports = router;
