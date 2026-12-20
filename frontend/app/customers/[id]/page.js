'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import LoanYearFilter, { loanYearOf, formatLoanYear } from '../../_components/LoanYearFilter';

export default function CustomerDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedLoanId, setExpandedLoanId] = useState(null);
  const [loanYear, setLoanYear] = useState('all');
  const [loanYearType, setLoanYearType] = useState('calendar');
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editAadhar, setEditAadhar] = useState('');
  const [editPan, setEditPan] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editError, setEditError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingLoanDelete, setConfirmingLoanDelete] = useState(null);
  const [loanDeleteError, setLoanDeleteError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [showAddLoan, setShowAddLoan] = useState(false);
  const [newLoanPrincipal, setNewLoanPrincipal] = useState('');
  const [newLoanRate, setNewLoanRate] = useState('');
  const [newLoanDate, setNewLoanDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [newLoanDueDate, setNewLoanDueDate] = useState('');
  const [newLoanNotes, setNewLoanNotes] = useState('');
  const [newLoanPhotos, setNewLoanPhotos] = useState(null);
  const [newLoanGoldWeight, setNewLoanGoldWeight] = useState('');
  const [newLoanGoldPurity, setNewLoanGoldPurity] = useState('');
  const [newLoanGoldRate, setNewLoanGoldRate] = useState('');
  const [newLoanSilverWeight, setNewLoanSilverWeight] = useState('');
  const [newLoanSilverPurity, setNewLoanSilverPurity] = useState('');
  const [newLoanSilverRate, setNewLoanSilverRate] = useState('');
  const [newLoanError, setNewLoanError] = useState('');

  const newLoanGoldValue = (newLoanGoldWeight && newLoanGoldRate && newLoanGoldPurity) ? (parseFloat(newLoanGoldWeight) * (parseFloat(newLoanGoldPurity) / 100) * parseFloat(newLoanGoldRate)).toFixed(2) : '';
  const newLoanSilverValue = (newLoanSilverWeight && newLoanSilverRate && newLoanSilverPurity) ? (parseFloat(newLoanSilverWeight) * (parseFloat(newLoanSilverPurity) / 100) * parseFloat(newLoanSilverRate)).toFixed(2) : '';
  const [newLoanSubmitting, setNewLoanSubmitting] = useState(false);
  const [payingLoanId, setPayingLoanId] = useState(null);

  const [editingLoanId, setEditingLoanId] = useState(null);
  const [editLoanForm, setEditLoanForm] = useState({});
  const [editLoanSubmitting, setEditLoanSubmitting] = useState(false);
  const [editLoanError, setEditLoanError] = useState('');
  const [expandedHistoryLoanId, setExpandedHistoryLoanId] = useState(null);

  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [confirmingNewPhotoDeleteIndex, setConfirmingNewPhotoDeleteIndex] = useState(null);
  const [confirmingExistingPhotoDeleteId, setConfirmingExistingPhotoDeleteId] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [paymentError, setPaymentError] = useState('');
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  useEffect(() => {
    if (editingLoanId) {
      setEditLoanForm(prev => {
        const goldVal = (prev.gold_weight && prev.gold_rate && prev.gold_purity) ? (parseFloat(prev.gold_weight) * (parseFloat(prev.gold_purity) / 100) * parseFloat(prev.gold_rate)).toFixed(2) : '';
        const silverVal = (prev.silver_weight && prev.silver_rate && prev.silver_purity) ? (parseFloat(prev.silver_weight) * (parseFloat(prev.silver_purity) / 100) * parseFloat(prev.silver_rate)).toFixed(2) : '';
        
        if (prev.gold_value !== goldVal || prev.silver_value !== silverVal) {
          return { ...prev, gold_value: goldVal, silver_value: silverVal };
        }
        return prev;
      });
    }
  }, [editLoanForm.gold_weight, editLoanForm.gold_rate, editLoanForm.gold_purity, editLoanForm.silver_weight, editLoanForm.silver_rate, editLoanForm.silver_purity, editingLoanId]);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/customers/${id}`, { credentials: 'include' })
      .then(res => {
        if (!res.ok) throw new Error('Failed to load customer');
        return res.json();
      })
      .then(data => {
        setCustomer(data);
        setEditName(data.name || '');
        setEditPhone(data.phone || '');
        setEditAddress(data.address || '');
        setEditAadhar(data.aadhar_number || '');
        setEditPan(data.pan_number || '');
        setEditEmail(data.email || '');
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  async function handleSaveEdit() {
    setEditError('');
    if (editPhone && !/^\d{10}$/.test(editPhone)) {
      setEditError('Phone number must be exactly 10 digits');
      return;
    }
    if (editAadhar && !/^\d{12}$/.test(editAadhar)) {
      setEditError('Aadhar number must be exactly 12 digits');
      return;
    }
    if (editPan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(editPan)) {
      setEditError('PAN number must be in the format ABCDE1234F');
      return;
    }
    if (editEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail)) {
      setEditError('Email address is not valid');
      return;
    }
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/customers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: editName,
          phone: editPhone,
          address: editAddress,
          aadhar_number: editAadhar,
          pan_number: editPan,
          email: editEmail,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update customer');
      }
      const updated = await res.json();
      setCustomer(prev => ({ ...prev, ...updated }));
      setEditing(false);
    } catch (err) {
      setEditError(err.message);
    }
  }

  async function handleAddPhotos(loanId, files) {
    setPhotoError('');
    try {
      const formData = new FormData();
      Array.from(files).forEach(file => formData.append('photos', file));

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/loans/${loanId}/photos`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) throw new Error('Failed to add photos');
      const newPhotos = await res.json();

      setCustomer(prev => ({
        ...prev,
        loans: prev.loans.map(l =>
          l.id === loanId ? { ...l, photos: [...l.photos, ...newPhotos] } : l
        ),
      }));
    } catch (err) {
      setPhotoError(err.message);
    }
  }

  async function handleDeletePhoto(loanId, photoId) {
    setPhotoError('');
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/loans/${loanId}/photos/${photoId}`,
        { method: 'DELETE', credentials: 'include' }
      );
      if (!res.ok) throw new Error('Failed to delete photo');

      setCustomer(prev => ({
        ...prev,
        loans: prev.loans.map(l =>
          l.id === loanId
            ? { ...l, photos: l.photos.filter(p => p.id !== photoId) }
            : l
        ),
      }));
    } catch (err) {
      setPhotoError(err.message);
    }
  }

  async function handleDeleteLoan(loanId) {
    setLoanDeleteError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/loans/${loanId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete loan');
      }
      setCustomer(prev => ({
        ...prev,
        loans: prev.loans.map(l => l.id === loanId ? { ...l, is_deleted: true } : l),
      }));
      setConfirmingLoanDelete(null);
      if (expandedLoanId === loanId) {
        setExpandedLoanId(null);
      }
    } catch (err) {
      setLoanDeleteError(err.message);
    }
  }

  async function handleDelete() {
    setDeleteError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/customers/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete customer');
      }
      router.push('/');
    } catch (err) {
      setDeleteError(err.message);
    }
    setConfirmingDelete(false);
  }

  async function handleAddLoan() {
    setNewLoanError('');
    if (!newLoanPrincipal || Number(newLoanPrincipal) <= 0) {
      setNewLoanError('Principal amount is required');
      return;
    }
    if (!newLoanRate || Number(newLoanRate) <= 0) {
      setNewLoanError('Interest rate is required');
      return;
    }
    if (!newLoanDate) {
      setNewLoanError('Loan date is required');
      return;
    }
    if (!newLoanDueDate) {
      setNewLoanError('Due date is required');
      return;
    }
    if ((newLoanGoldWeight || newLoanGoldRate || newLoanGoldValue) && !newLoanGoldPurity) {
      setNewLoanError('Gold purity % is required');
      return;
    }
    if ((newLoanSilverWeight || newLoanSilverRate || newLoanSilverValue) && !newLoanSilverPurity) {
      setNewLoanError('Silver purity % is required');
      return;
    }
    setNewLoanSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('customer_id', id);
      formData.append('original_principal', newLoanPrincipal);
      formData.append('interest_rate', newLoanRate);
      formData.append('loan_date', newLoanDate);
      if (newLoanDueDate) formData.append('due_date', newLoanDueDate);
      formData.append('notes', newLoanNotes);
      if (newLoanGoldWeight) formData.append('gold_weight', newLoanGoldWeight);
      if (newLoanGoldPurity) formData.append('gold_purity', newLoanGoldPurity);
      if (newLoanGoldRate) formData.append('gold_rate', newLoanGoldRate);
      if (newLoanGoldValue) formData.append('gold_value', newLoanGoldValue);
      if (newLoanSilverWeight) formData.append('silver_weight', newLoanSilverWeight);
      if (newLoanSilverPurity) formData.append('silver_purity', newLoanSilverPurity);
      if (newLoanSilverRate) formData.append('silver_rate', newLoanSilverRate);
      if (newLoanSilverValue) formData.append('silver_value', newLoanSilverValue);
      if (newLoanPhotos) {
        Array.from(newLoanPhotos).forEach(file => formData.append('photos', file));
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/loans`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create loan');
      }
      const newLoan = await res.json();
      setCustomer(prev => ({
        ...prev,
        loans: [
          {
            ...newLoan,
            interest_shortfall: newLoan.interest_shortfall || '0',
            days_since_last_payment: 0,
            interest_accrued_today: 0,
            total_owed: parseFloat(newLoan.outstanding_principal) + parseFloat(newLoan.interest_shortfall || 0),
            payments: [],
            photos: [],
            ledger: newLoan.ledger || [],
          },
          ...prev.loans,
        ],
      }));
      setShowAddLoan(false);
      setNewLoanPrincipal('');
      setNewLoanRate('');
      setNewLoanDate(new Date().toLocaleDateString('en-CA'));
      setNewLoanDueDate('');
      setNewLoanNotes('');
      setNewLoanPhotos(null);
      setNewLoanGoldWeight('');
      setNewLoanGoldPurity('');
      setNewLoanGoldRate('');
      setNewLoanSilverWeight('');
      setNewLoanSilverPurity('');
      setNewLoanSilverRate('');
    } catch (err) {
      setNewLoanError(err.message);
    } finally {
      setNewLoanSubmitting(false);
    }
  }

  async function handleAddPayment(loanId) {
    setPaymentError('');
    if (!paymentAmount || Number(paymentAmount) <= 0) {
      setPaymentError('Payment amount is required');
      return;
    }
    if (!paymentDate) {
      setPaymentError('Payment date is required');
      return;
    }
    setPaymentSubmitting(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          loan_id: loanId,
          amount_paid: paymentAmount,
          payment_date: paymentDate,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to record payment');
      }

      const refreshed = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/customers/${id}`, {
        credentials: 'include',
      });
      if (!refreshed.ok) throw new Error('Payment saved, but failed to refresh customer data');
      const data = await refreshed.json();
      setCustomer(data);

      setPayingLoanId(null);
      setPaymentAmount('');
      setPaymentDate(new Date().toLocaleDateString('en-CA'));
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setPaymentSubmitting(false);
    }
  }

  function startEditLoan(loan) {
    setEditingLoanId(loan.id);
    setEditLoanError('');
    setEditLoanForm({
      original_principal: loan.original_principal,
      interest_rate: loan.interest_rate,
      loan_date: loan.loan_date ? loan.loan_date.split('T')[0] : '',
      due_date: loan.due_date ? loan.due_date.split('T')[0] : '',
      notes: loan.notes || '',
      gold_weight: loan.gold_weight || '',
      gold_purity: loan.gold_purity || '',
      gold_rate: loan.gold_rate || '',
      gold_value: loan.gold_value || '',
      silver_weight: loan.silver_weight || '',
      silver_purity: loan.silver_purity || '',
      silver_rate: loan.silver_rate || '',
      silver_value: loan.silver_value || '',
    });
  }

  async function handleSaveLoanEdit() {
    setEditLoanError('');
    setEditLoanSubmitting(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/loans/${editingLoanId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(editLoanForm),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update loan');
      }

      const refreshed = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/customers/${id}`, {
        credentials: 'include',
      });
      if (!refreshed.ok) throw new Error('Loan updated, but failed to refresh customer data');
      const data = await refreshed.json();
      setCustomer(data);

      setEditingLoanId(null);
    } catch (err) {
      setEditLoanError(err.message);
    } finally {
      setEditLoanSubmitting(false);
    }
  }

  if (loading) return <div className="min-h-screen bg-[#FAF9F6] p-6 text-[#78716C]">Loading...</div>;
  if (error) return <div className="min-h-screen bg-[#FAF9F6] p-6 text-red-700">{error}</div>;

  const loanYearOptions = [...new Set(customer.loans.map(l => loanYearOf(l.loan_date, loanYearType)))]
    .filter(y => y !== null)
    .sort((a, b) => b - a);
  const visibleLoans = loanYear === 'all'
    ? customer.loans
    : customer.loans.filter(l => loanYearOf(l.loan_date, loanYearType) === Number(loanYear));

  // Loans that still have money owed — deleted and closed/overpaid loans are left out.
  const loansWithDue = customer.loans.filter(l => !l.is_deleted && Number(l.total_owed) > 0);

  function buildReminderLink() {
    const totalDue = loansWithDue
      .reduce((sum, loan) => sum + Number(loan.total_owed), 0)
      .toFixed(2);
    const message = `Hi ${customer.name}, this is a reminder from Demo Jewellers. Your total amount due is ₹${totalDue}. Please contact us at your earliest convenience.`;
    return `sms:${customer.phone}?body=${encodeURIComponent(message)}`;
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <div className="border-b border-[#E7E5E4] px-6 py-5">
        <Link href="/" className="text-sm text-[#A16207] hover:underline">
          &larr; Back to customers
        </Link>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            {customer.photo_path ? (
              <img
                src={`${process.env.NEXT_PUBLIC_API_URL}/${customer.photo_path.replace(/\\/g, '/')}`}
                alt={customer.name}
                className="w-16 h-16 rounded-full object-cover border border-[#E7E5E4]"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#F0EDE6] border border-[#E7E5E4] flex items-center justify-center text-[#A8A29E]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
                </svg>
              </div>
            )}

            {!editing ? (
              <div>
                <h1 className="text-2xl font-semibold text-[#292524]">{customer.name}</h1>
                <p className="text-sm text-[#78716C] mt-0.5">{customer.phone}</p>
                <p className="text-sm text-[#78716C]">{customer.address}</p>
                {customer.aadhar_number && (
                  <p className="text-sm text-[#78716C]">Aadhar: {customer.aadhar_number}</p>
                )}
                {customer.pan_number && (
                  <p className="text-sm text-[#78716C]">PAN: {customer.pan_number}</p>
                )}
                {customer.email && (
                  <p className="text-sm text-[#78716C]">{customer.email}</p>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Name"
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="Phone"
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Address"
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <input
                  type="text"
                  value={editAadhar}
                  onChange={(e) => setEditAadhar(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="Aadhar number (optional)"
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <input
                  type="text"
                  value={editPan}
                  onChange={(e) => setEditPan(e.target.value.toUpperCase().slice(0, 10))}
                  placeholder="PAN number (optional)"
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                {editError && <p className="text-red-700 text-xs">{editError}</p>}
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveEdit}
                    className="bg-[#A16207] text-white text-xs px-3 py-1 rounded"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditing(false)}
                    className="border border-[#E7E5E4] text-[#292524] text-xs px-3 py-1 rounded"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {!editing && (
            <div className="flex gap-2 text-sm items-center">
              {customer.phone && loansWithDue.length > 0 && (
                <a
                  href={buildReminderLink()}
                  className="bg-[#A16207] text-white text-xs px-3 py-1.5 rounded hover:bg-[#854D0E]"
                >
                  Send Reminder
                </a>
              )}
              <a
                href={`${process.env.NEXT_PUBLIC_API_URL}/api/customers/${id}/pdf`}
                className="border border-[#A16207] text-[#A16207] text-xs px-3 py-1.5 rounded hover:bg-[#FEF3C7]"
              >
                Download Statement
              </a>
              <button onClick={() => setEditing(true)} className="text-[#A16207] hover:underline">
                Edit
              </button>
              <button onClick={() => setConfirmingDelete(true)} className="text-red-700 hover:underline">
                Delete
              </button>
            </div>
          )}
        </div>

        {confirmingDelete && (
          <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3 text-sm">
            <p className="text-red-800 mb-2">
                Delete {customer.name} and all their loans, payments, and photos? This cannot be undone.
              </p>
            <div className="flex gap-2">
              <button
                onClick={handleDelete}
                className="bg-red-700 text-white text-xs px-3 py-1.5 rounded"
              >
                Yes, delete
              </button>
              <button
                onClick={() => setConfirmingDelete(false)}
                className="border border-red-200 text-red-800 text-xs px-3 py-1.5 rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        {deleteError && <p className="text-red-700 text-sm mt-2">{deleteError}</p>}
      </div>

      <div className="p-6 max-w-2xl">
        <div className="mb-4">
          {!showAddLoan ? (
            <button
              onClick={() => setShowAddLoan(true)}
              className="bg-[#A16207] text-white text-sm px-4 py-2 rounded"
            >
              + Add Loan
            </button>
          ) : (
            <div className="bg-white border border-[#E7E5E4] rounded-xl p-5">
              <h3 className="font-semibold text-[#292524] mb-3">New Loan</h3>
              <div className="flex flex-col gap-2">
                <input
                  type="number"
                  value={newLoanPrincipal}
                  onChange={(e) => setNewLoanPrincipal(e.target.value)}
                  placeholder="Principal amount (₹)"
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <input
                  type="number"
                  step="0.1"
                  value={newLoanRate}
                  onChange={(e) => setNewLoanRate(e.target.value)}
                  placeholder="Interest rate (% per month)"
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <input
                  type="date"
                  value={newLoanDate}
                  onChange={(e) => setNewLoanDate(e.target.value)}
                  required
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <label className="text-xs text-[#57534E] mt-1 -mb-1">Due date</label>
                <input
                  type="date"
                  value={newLoanDueDate}
                  onChange={(e) => setNewLoanDueDate(e.target.value)}
                  required
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                <textarea
                  value={newLoanNotes}
                  onChange={(e) => setNewLoanNotes(e.target.value)}
                  placeholder="Notes (optional)"
                  rows={2}
                  className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                />
                
                <div className="border border-[#E7E5E4] rounded p-2 bg-[#F5F5F4] mt-1">
                  <p className="text-xs font-semibold text-[#57534E] mb-2">Gold Details (Optional)</p>
                  <div className="flex gap-2">
                    <input type="number" placeholder="Weight (g)" value={newLoanGoldWeight} onChange={e => setNewLoanGoldWeight(e.target.value)} className="w-1/4 border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-xs" />
                    <input type="number" placeholder="Purity (%)" value={newLoanGoldPurity} onChange={e => setNewLoanGoldPurity(e.target.value)} min="0" max="100" className="w-1/4 border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-xs" />
                    <input type="number" placeholder="Rate/g" value={newLoanGoldRate} onChange={e => setNewLoanGoldRate(e.target.value)} className="w-1/4 border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-xs" />
                    <div className="w-1/4 border border-[#E7E5E4] bg-[#F5F5F4] text-[#78716C] px-2 py-1 rounded text-xs flex items-center">
                      {newLoanGoldValue ? `₹${newLoanGoldValue}` : 'Value'}
                    </div>
                  </div>
                </div>

                <div className="border border-[#E7E5E4] rounded p-2 bg-[#F5F5F4] mt-1 mb-1">
                  <p className="text-xs font-semibold text-[#57534E] mb-2">Silver Details (Optional)</p>
                  <div className="flex gap-2">
                    <input type="number" placeholder="Weight (g)" value={newLoanSilverWeight} onChange={e => setNewLoanSilverWeight(e.target.value)} className="w-1/4 border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-xs" />
                    <input type="number" placeholder="Purity (%)" value={newLoanSilverPurity} onChange={e => setNewLoanSilverPurity(e.target.value)} min="0" max="100" className="w-1/4 border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-xs" />
                    <input type="number" placeholder="Rate/g" value={newLoanSilverRate} onChange={e => setNewLoanSilverRate(e.target.value)} className="w-1/4 border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-xs" />
                    <div className="w-1/4 border border-[#E7E5E4] bg-[#F5F5F4] text-[#78716C] px-2 py-1 rounded text-xs flex items-center">
                      {newLoanSilverValue ? `₹${newLoanSilverValue}` : 'Value'}
                    </div>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-[#78716C] mb-1">Photos (optional)</p>
                  <div className="flex gap-2">
                    <label className="flex-1 text-center border border-[#E7E5E4] rounded px-3 py-2 text-xs text-[#292524] cursor-pointer hover:border-[#D6D3D1] bg-white">
                      Take photo
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => setNewLoanPhotos(prev => [...(prev || []), ...Array.from(e.target.files)])}
                        className="hidden"
                      />
                    </label>
                    <label className="flex-1 text-center border border-[#E7E5E4] rounded px-3 py-2 text-xs text-[#292524] cursor-pointer hover:border-[#D6D3D1] bg-white">
                      Choose from gallery
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => setNewLoanPhotos(prev => [...(prev || []), ...Array.from(e.target.files)])}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {newLoanPhotos && newLoanPhotos.length > 0 && (
                    <div className="flex gap-1 flex-wrap mt-2">
                      {Array.from(newLoanPhotos).map((p, i) => (
                        <div key={i} className="text-[10px] bg-[#E7E5E4] text-[#57534E] px-2 py-1 rounded flex items-center gap-1">
                          {p.name}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setConfirmingNewPhotoDeleteIndex(i);
                            }}
                            className="text-red-500 hover:text-red-700 ml-1 font-bold"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {confirmingNewPhotoDeleteIndex !== null && (
                    <div className="mt-2 bg-red-50 border border-red-200 rounded-lg p-3 w-full">
                      <p className="text-red-800 mb-2 text-sm">Remove this photo?</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setNewLoanPhotos(prev => {
                              const arr = Array.from(prev || []);
                              arr.splice(confirmingNewPhotoDeleteIndex, 1);
                              return arr.length > 0 ? arr : null;
                            });
                            setConfirmingNewPhotoDeleteIndex(null);
                          }}
                          className="bg-red-700 text-white text-xs px-3 py-1.5 rounded"
                        >
                          Yes, remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingNewPhotoDeleteIndex(null)}
                          className="border border-red-200 text-red-800 text-xs px-3 py-1.5 rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                {newLoanError && <p className="text-red-700 text-xs">{newLoanError}</p>}
                <div className="flex gap-2 mt-1">
                  <button
                    onClick={handleAddLoan}
                    disabled={newLoanSubmitting}
                    className="bg-[#A16207] text-white text-xs px-3 py-1.5 rounded disabled:opacity-50"
                  >
                    {newLoanSubmitting ? 'Saving...' : 'Save Loan'}
                  </button>
                  <button
                    onClick={() => { setShowAddLoan(false); setNewLoanError(''); }}
                    className="border border-[#E7E5E4] text-[#292524] text-xs px-3 py-1.5 rounded"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {customer.loans.length === 0 && (
          <p className="text-[#78716C]">No amount due right now.</p>
        )}

        {customer.loans.length > 0 && (
          <div className="mb-4">
            <LoanYearFilter
              years={loanYearOptions}
              year={loanYear}
              yearType={loanYearType}
              onYearChange={setLoanYear}
              onYearTypeChange={(type) => { setLoanYearType(type); setLoanYear('all'); }}
            />
            {loanYear !== 'all' && (
              <p className="text-xs text-[#78716C] mt-2">
                Showing {visibleLoans.length} of {customer.loans.length} loans taken in{' '}
                <span className="font-semibold text-[#A16207]">{formatLoanYear(Number(loanYear), loanYearType)}</span>
                {' · '}
                <button onClick={() => setLoanYear('all')} className="text-[#A16207] hover:underline">
                  Show all
                </button>
              </p>
            )}
            {loanYear !== 'all' && visibleLoans.length === 0 && (
              <p className="text-[#78716C] mt-2">No loans taken in {formatLoanYear(Number(loanYear), loanYearType)}.</p>
            )}
          </div>
        )}

        {visibleLoans.map(loan => {
          const isExpanded = expandedLoanId === loan.id;

          let statusClass = 'bg-white border-[#E7E5E4]';
          let statusBadge = null;
          const isClosed = loan.total_owed <= 0;
          
          const today = new Date();
          today.setHours(0,0,0,0);
          const loanDueDate = loan.due_date ? new Date(loan.due_date) : null;
          if (loanDueDate) loanDueDate.setHours(0,0,0,0);
          
          const isOverdue = loanDueDate && loanDueDate < today;
          
          if (loan.is_deleted) {
            statusClass = 'bg-[#F5F5F4] border-[#E7E5E4] opacity-75';
            statusBadge = <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">Deleted</span>;
          } else if (isClosed) {
            statusClass = 'bg-[#F5F5F4] border-[#E7E5E4] opacity-75';
            statusBadge = <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">Closed</span>;
          } else if (isOverdue) {
            statusClass = 'bg-[#FEF2F2] border-[#FECACA]';
            statusBadge = <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">Overdue</span>;
          } else {
            statusBadge = <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">Active</span>;
          }

          return (
            <div
              key={loan.id}
              className={`border rounded-xl p-5 mb-4 ${statusClass}`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm text-[#78716C]">Amount due today</p>
                    {statusBadge}
                  </div>
                  <p className="text-3xl font-semibold text-[#A16207]">
                    ₹{Number(loan.total_owed || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </p>
                </div>
                <button
                  onClick={() => setExpandedLoanId(isExpanded ? null : loan.id)}
                  className="text-sm text-[#A16207] hover:underline mt-1"
                >
                  {isExpanded ? 'Hide details' : 'View details'}
                </button>
              </div>

              {isExpanded && editingLoanId === loan.id && (
                <div className="mt-4 pt-4 border-t border-[#E7E5E4] text-sm text-[#44403C] space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-[#78716C] mb-1 block">Principal (₹)</label>
                      <input type="number" className="w-full border border-[#E7E5E4] bg-white rounded px-2 py-1.5" value={editLoanForm.original_principal} onChange={e => setEditLoanForm({...editLoanForm, original_principal: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#78716C] mb-1 block">Interest Rate (%)</label>
                      <input type="number" step="0.1" className="w-full border border-[#E7E5E4] bg-white rounded px-2 py-1.5" value={editLoanForm.interest_rate} onChange={e => setEditLoanForm({...editLoanForm, interest_rate: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#78716C] mb-1 block">Loan Date</label>
                      <input type="date" className="w-full border border-[#E7E5E4] bg-white rounded px-2 py-1.5" value={editLoanForm.loan_date} onChange={e => setEditLoanForm({...editLoanForm, loan_date: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#78716C] mb-1 block">Due Date</label>
                      <input type="date" className="w-full border border-[#E7E5E4] bg-white rounded px-2 py-1.5" value={editLoanForm.due_date} onChange={e => setEditLoanForm({...editLoanForm, due_date: e.target.value})} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#78716C] mb-1 block">Notes</label>
                    <textarea className="w-full border border-[#E7E5E4] bg-white rounded px-2 py-1.5" rows={2} value={editLoanForm.notes} onChange={e => setEditLoanForm({...editLoanForm, notes: e.target.value})} />
                  </div>
                  <div className="bg-[#FAF9F6] border border-[#E7E5E4] rounded-lg p-3">
                    <p className="text-xs font-semibold mb-2">Gold Details</p>
                    <div className="flex gap-2 text-xs">
                      <input type="number" placeholder="Weight(g)" className="flex-1 border border-[#E7E5E4] rounded px-2 py-1.5" value={editLoanForm.gold_weight} onChange={e => setEditLoanForm({...editLoanForm, gold_weight: e.target.value})} />
                      <input type="number" placeholder="Purity(%)" className="flex-1 border border-[#E7E5E4] rounded px-2 py-1.5" value={editLoanForm.gold_purity} onChange={e => setEditLoanForm({...editLoanForm, gold_purity: e.target.value})} />
                      <input type="number" placeholder="Rate/g" className="flex-1 border border-[#E7E5E4] rounded px-2 py-1.5" value={editLoanForm.gold_rate} onChange={e => setEditLoanForm({...editLoanForm, gold_rate: e.target.value})} />
                      <input type="text" placeholder="Value" className="flex-1 border border-[#E7E5E4] rounded px-2 py-1.5 bg-[#F5F5F4] cursor-not-allowed text-[#78716C]" value={editLoanForm.gold_value ? `₹${editLoanForm.gold_value}` : ''} readOnly />
                    </div>
                  </div>
                  <div className="bg-[#FAF9F6] border border-[#E7E5E4] rounded-lg p-3">
                    <p className="text-xs font-semibold mb-2">Silver Details</p>
                    <div className="flex gap-2 text-xs">
                      <input type="number" placeholder="Weight(g)" className="flex-1 border border-[#E7E5E4] rounded px-2 py-1.5" value={editLoanForm.silver_weight} onChange={e => setEditLoanForm({...editLoanForm, silver_weight: e.target.value})} />
                      <input type="number" placeholder="Purity(%)" className="flex-1 border border-[#E7E5E4] rounded px-2 py-1.5" value={editLoanForm.silver_purity} onChange={e => setEditLoanForm({...editLoanForm, silver_purity: e.target.value})} />
                      <input type="number" placeholder="Rate/g" className="flex-1 border border-[#E7E5E4] rounded px-2 py-1.5" value={editLoanForm.silver_rate} onChange={e => setEditLoanForm({...editLoanForm, silver_rate: e.target.value})} />
                      <input type="text" placeholder="Value" className="flex-1 border border-[#E7E5E4] rounded px-2 py-1.5 bg-[#F5F5F4] cursor-not-allowed text-[#78716C]" value={editLoanForm.silver_value ? `₹${editLoanForm.silver_value}` : ''} readOnly />
                    </div>
                  </div>
                  {editLoanError && <p className="text-red-700 text-xs">{editLoanError}</p>}
                  <div className="flex gap-2 mt-2">
                    <button onClick={handleSaveLoanEdit} disabled={editLoanSubmitting} className="bg-[#A16207] text-white text-xs px-4 py-2 rounded disabled:opacity-50">
                      {editLoanSubmitting ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button onClick={() => setEditingLoanId(null)} className="border border-[#E7E5E4] text-[#292524] text-xs px-4 py-2 rounded">
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {isExpanded && editingLoanId !== loan.id && (
                <div className="mt-4 pt-4 border-t border-[#E7E5E4] text-sm text-[#44403C] space-y-1.5">
                  <div className="flex justify-between items-center mb-1">
                    <p>Interest rate: {loan.interest_rate}% per month</p>
                    {!loan.is_deleted && (
                      <button onClick={() => startEditLoan(loan)} className="text-[#A16207] hover:underline text-xs border border-[#E7E5E4] rounded px-2 py-1">
                        Edit Details
                      </button>
                    )}
                  </div>
                  {loan.notes && <p>Notes: {loan.notes}</p>}

                  <div className="mt-3 p-3 bg-[#FAF9F6] border border-[#E7E5E4] rounded-lg">
                    <p className="font-semibold text-[#292524] mb-1">Gold Details</p>
                    {(loan.gold_weight || loan.gold_rate) ? (
                      <div className="flex gap-4 text-xs">
                        <p>Weight: {loan.gold_weight}g</p>
                        {loan.gold_purity && <p>Purity: {loan.gold_purity}%</p>}
                        <p>Rate: ₹{loan.gold_rate}/g</p>
                        <p>Value: ₹{Number(loan.gold_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                      </div>
                    ) : (
                      <p className="text-xs text-[#78716C]">No gold pledged.</p>
                    )}
                  </div>

                  <div className="mt-3 p-3 bg-[#FAF9F6] border border-[#E7E5E4] rounded-lg">
                    <p className="font-semibold text-[#292524] mb-1">Silver Details</p>
                    {(loan.silver_weight || loan.silver_rate) ? (
                      <div className="flex gap-4 text-xs">
                        <p>Weight: {loan.silver_weight}g</p>
                        {loan.silver_purity && <p>Purity: {loan.silver_purity}%</p>}
                        <p>Rate: ₹{loan.silver_rate}/g</p>
                        <p>Value: ₹{Number(loan.silver_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                      </div>
                    ) : (
                      <p className="text-xs text-[#78716C]">No silver pledged.</p>
                    )}
                  </div>

                  <div className="overflow-x-auto mt-3 border border-[#E7E5E4] rounded-lg">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="bg-[#F0EDE6] text-left text-[#78716C]">
                          <th className="px-3 py-2 font-medium">Date</th>
                          <th className="px-3 py-2 font-medium">Event</th>
                          <th className="px-3 py-2 font-medium text-right">Payment Amount</th>
                          <th className="px-3 py-2 font-medium text-right">Principal Balance</th>
                          <th className="px-3 py-2 font-medium text-right">Interest Outstanding</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loan.ledger?.map((row, i) => (
                          <tr
                            key={i}
                            className={
                              row.isSummaryRow
                                ? 'bg-[#FEF3C7] font-semibold text-[#292524]'
                                : 'border-t border-[#E7E5E4]'
                            }
                          >
                            <td className="px-3 py-2 whitespace-nowrap">{row.date}</td>
                            <td className="px-3 py-2">{row.event}</td>
                            <td className="px-3 py-2 text-right">
                              {row.paymentTotal !== undefined ? `₹${row.paymentTotal.toFixed(2)}` : '—'}
                            </td>
                            <td className="px-3 py-2 text-right">₹{row.principalBalance.toFixed(2)}</td>
                            <td className="px-3 py-2 text-right">₹{row.interestOwedAtRow.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex gap-2 flex-wrap mt-2 mb-1">
                    {loan.photos?.map(p => (
                      <div key={p.id} className="relative w-16 h-16">
                        <img
                          src={`${process.env.NEXT_PUBLIC_API_URL}/${p.photo_path.replace(/\\/g, '/')}`}
                          alt="Jewellery"
                          onClick={() => setLightboxPhoto(`${process.env.NEXT_PUBLIC_API_URL}/${p.photo_path.replace(/\\/g, '/')}`)}
                          className="w-16 h-16 rounded-lg object-cover border border-[#E7E5E4] cursor-pointer"
                        />
                        <button
                          onClick={() => setConfirmingExistingPhotoDeleteId(p.id)}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-white border border-[#E7E5E4] rounded-full text-xs text-[#78716C] flex items-center justify-center hover:text-red-700"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <label className="w-16 h-16 rounded-lg border border-dashed border-[#D6D3D1] flex items-center justify-center text-[#A16207] text-xl cursor-pointer hover:border-[#A16207]">
                      +
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleAddPhotos(loan.id, e.target.files)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {confirmingExistingPhotoDeleteId && (
                    <div className="mt-2 bg-red-50 border border-red-200 rounded-lg p-3 mb-2">
                      <p className="text-red-800 mb-2 text-sm">Remove this photo?</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            handleDeletePhoto(loan.id, confirmingExistingPhotoDeleteId);
                            setConfirmingExistingPhotoDeleteId(null);
                          }}
                          className="bg-red-700 text-white text-xs px-3 py-1.5 rounded"
                        >
                          Yes, remove
                        </button>
                        <button
                          onClick={() => setConfirmingExistingPhotoDeleteId(null)}
                          className="border border-red-200 text-red-800 text-xs px-3 py-1.5 rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  {photoError && <p className="text-red-700 text-xs mb-2">{photoError}</p>}

                  <h3 className="mt-4 font-semibold text-[#292524]">Payment history</h3>
                  {loan.payments.length === 0 && (
                    <p className="text-[#78716C]">No payments yet.</p>
                  )}
                  {loan.payments?.map(p => (
                    <p key={p.id} className="text-[#57534E]">
                      {p.payment_date}: ₹{Number(p.amount_paid || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })} paid
                    </p>
                  ))}

                  {!loan.is_deleted && payingLoanId !== loan.id && (
                    <button
                      onClick={() => { setPayingLoanId(loan.id); setPaymentError(''); }}
                      className="bg-[#A16207] text-white text-xs px-3 py-1.5 rounded mt-2"
                    >
                      Record Payment
                    </button>
                  )}
                  {!loan.is_deleted && payingLoanId === loan.id && (
                    <div className="mt-3 bg-[#FAF9F6] border border-[#E7E5E4] rounded-lg p-3">
                      <div className="flex flex-col gap-2">
                        <input
                          type="number"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          placeholder="Amount paid (₹)"
                          className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                        />
                        <input
                          type="date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="border border-[#E7E5E4] bg-white text-[#292524] px-2 py-1 rounded text-sm"
                        />
                        {paymentError && <p className="text-red-700 text-xs">{paymentError}</p>}
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={() => handleAddPayment(loan.id)}
                            disabled={paymentSubmitting}
                            className="bg-[#A16207] text-white text-xs px-3 py-1.5 rounded disabled:opacity-50"
                          >
                            {paymentSubmitting ? 'Saving...' : 'Save Payment'}
                          </button>
                          <button
                            onClick={() => { setPayingLoanId(null); setPaymentError(''); }}
                            className="border border-[#E7E5E4] text-[#292524] text-xs px-3 py-1.5 rounded"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {!loan.is_deleted && (
                    <button
                      onClick={() => setConfirmingLoanDelete(loan.id)}
                      className="text-red-700 text-xs hover:underline mt-2 block"
                    >
                      Delete this loan
                    </button>
                  )}

                  {!loan.is_deleted && confirmingLoanDelete === loan.id && (
                    <div className="mt-2 bg-red-50 border border-red-200 rounded-lg p-3">
                      <p className="text-red-800 mb-2">
                        Delete this loan and its payment history? This cannot be undone.
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDeleteLoan(loan.id)}
                          className="bg-red-700 text-white text-xs px-3 py-1.5 rounded"
                        >
                          Yes, delete
                        </button>
                        <button
                          onClick={() => setConfirmingLoanDelete(null)}
                          className="border border-red-200 text-red-800 text-xs px-3 py-1.5 rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mt-6 pt-4 border-t border-[#E7E5E4]">
                    <button 
                      onClick={() => setExpandedHistoryLoanId(expandedHistoryLoanId === loan.id ? null : loan.id)}
                      className="font-semibold text-[#292524] flex items-center justify-between w-full hover:bg-[#F5F5F4] p-2 rounded-lg transition-colors"
                    >
                      <span>Edit History</span>
                      <span className="text-[#A16207]">{expandedHistoryLoanId === loan.id ? '▲' : '▼'}</span>
                    </button>
                    {expandedHistoryLoanId === loan.id && (
                      <div className="mt-3 space-y-2 px-2">
                        {loan.history && loan.history.length > 0 ? (
                          loan.history.map(h => (
                            <div key={h.id} className="p-3 bg-white border border-[#E7E5E4] rounded-lg text-xs text-[#57534E] flex flex-col gap-1 shadow-sm">
                              <p className="text-[#292524]">
                                Changed <span className="font-semibold">{h.field_name}</span>
                              </p>
                              <p>
                                <span className="line-through text-red-500">{h.old_value || '(none)'}</span>
                                <span className="mx-2">→</span>
                                <span className="text-green-600 font-medium">{h.new_value || '(none)'}</span>
                              </p>
                              <p className="text-[10px] text-[#A8A29E] mt-1 text-right">
                                {new Date(h.changed_at).toLocaleString()} {h.changed_by ? `by ${h.changed_by}` : ''}
                              </p>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-[#78716C] py-2">No changes recorded yet.</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {lightboxPhoto && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div className="relative max-w-full max-h-full">
            <img src={lightboxPhoto} className="max-w-full max-h-[90vh] object-contain rounded-lg" alt="Enlarged view" />
            <button 
              onClick={() => setLightboxPhoto(null)}
              className="absolute -top-4 -right-4 bg-white text-black w-8 h-8 rounded-full flex items-center justify-center text-xl hover:bg-gray-200"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}