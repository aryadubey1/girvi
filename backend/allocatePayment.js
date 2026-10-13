const buildLoanLedger = require('./buildLoanLedger');

const round2 = (n) => Math.round(n * 100) / 100;

// Splits a payment into interest and principal (interest first), using the loan's
// balance AS OF THE PAYMENT DATE — so back-dated payments are not charged interest
// that had not yet accrued on that date.
//
// `payments` are the loan's existing payments (any order). Returns
// { error } when the payment is invalid or larger than the amount due on that date,
// otherwise { amountDue, interestComponent, principalComponent }.
function allocatePayment(loan, payments, amountPaid, paymentDate) {
  const paid = round2(parseFloat(amountPaid));
  if (!(paid > 0)) {
    return { error: 'Payment amount must be greater than zero' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate || '')) {
    return { error: 'Payment date is required' };
  }
  if (paymentDate < loan.loan_date) {
    return { error: `Payment date cannot be before the loan date (${loan.loan_date})` };
  }

  const priorPayments = payments
    .filter(p => p.payment_date <= paymentDate)
    .sort((a, b) => (a.payment_date < b.payment_date ? -1 : a.payment_date > b.payment_date ? 1 : 0));

  const { outstandingPrincipal, interestShortfall } = buildLoanLedger(loan, priorPayments, paymentDate).finalState;
  const interestDue = Math.max(0, round2(interestShortfall));
  const amountDue = round2(Math.max(0, outstandingPrincipal) + interestDue);

  if (paid > amountDue) {
    return {
      error: `Payment of ₹${paid} is more than the amount due on ${paymentDate} (₹${amountDue})`,
      amountDue,
    };
  }

  const interestComponent = Math.min(paid, interestDue);
  const principalComponent = round2(paid - interestComponent);

  return { amountDue, interestComponent, principalComponent };
}

module.exports = allocatePayment;
