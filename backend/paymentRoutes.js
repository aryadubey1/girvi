const express = require('express');
const router = express.Router();
const buildLoanLedger = require('./buildLoanLedger');
const allocatePayment = require('./allocatePayment');

router.post('/payments', async (req, res) => {
  const client = await req.db.connect();
  try {
    const { loan_id, amount_paid, payment_date } = req.body;

    await client.query('BEGIN');

    const loanResult = await client.query(
      'SELECT * FROM loans WHERE id = $1 FOR UPDATE',
      [loan_id]
    );

    if (loanResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Loan not found' });
    }

    const loan = loanResult.rows[0];

    if (loan.is_deleted) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot record a payment on a deleted loan' });
    }

    const paymentsResult = await client.query(
      'SELECT * FROM payments WHERE loan_id = $1 ORDER BY payment_date ASC, id ASC',
      [loan_id]
    );
    const payments = paymentsResult.rows;

    // Interest-first split against the balance on the payment date; rejects overpayment.
    const allocation = allocatePayment(loan, payments, amount_paid, payment_date);
    if (allocation.error) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: allocation.error });
    }
    const { interestComponent, principalComponent } = allocation;

    const paymentResult = await client.query(
      `INSERT INTO payments (loan_id, payment_date, amount_paid, interest_component, principal_component)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [loan_id, payment_date, interestComponent + principalComponent, interestComponent, principalComponent]
    );

    // Refresh the cached balance columns (used to find active loans) from the full ledger.
    const { finalState } = buildLoanLedger(loan, [...payments, paymentResult.rows[0]]);
    await client.query(
      'UPDATE loans SET outstanding_principal = $1, interest_shortfall = $2 WHERE id = $3',
      [finalState.outstandingPrincipal, finalState.interestShortfall, loan_id]
    );

    await client.query('COMMIT');
    res.status(201).json(paymentResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to record payment' });
  } finally {
    client.release();
  }
});

module.exports = router;
