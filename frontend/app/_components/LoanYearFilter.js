'use client';

// Loan-year filter shared by the dashboard and the customer page.
// yearType is 'calendar' (Jan–Dec) or 'fy' (Indian financial year, Apr–Mar).
// A financial year is identified by its starting year: 2025 = FY 2025-26.

export function loanYearOf(loanDate, yearType) {
  if (!loanDate) return null;
  const [y, m] = String(loanDate).slice(0, 10).split('-').map(Number);
  if (yearType === 'fy') return m >= 4 ? y : y - 1;
  return y;
}

export function formatLoanYear(year, yearType) {
  if (yearType === 'fy') return `FY ${year}-${String((year + 1) % 100).padStart(2, '0')}`;
  return String(year);
}

export default function LoanYearFilter({ years, year, yearType, onYearChange, onYearTypeChange }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <label htmlFor="loan-year" className="text-xs font-semibold text-[#78716C] uppercase tracking-wide">
        Loan year
      </label>
      <select
        id="loan-year"
        value={year}
        onChange={(e) => onYearChange(e.target.value)}
        className="bg-white text-[#292524] text-sm px-2 py-1.5 rounded-lg shadow-sm border border-[#E7E5E4] focus:ring-2 focus:ring-[#A16207] outline-none"
      >
        <option value="all">All years</option>
        {years.map(y => (
          <option key={y} value={String(y)}>
            {formatLoanYear(y, yearType)}
          </option>
        ))}
      </select>
      <div className="flex rounded-lg overflow-hidden border border-[#E7E5E4] text-xs font-semibold shadow-sm">
        {[
          { value: 'calendar', label: 'Calendar' },
          { value: 'fy', label: 'Financial (Apr–Mar)' },
        ].map(opt => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onYearTypeChange(opt.value)}
            aria-pressed={yearType === opt.value}
            className={
              yearType === opt.value
                ? 'bg-[#A16207] text-white px-2.5 py-1.5'
                : 'bg-white text-[#78716C] px-2.5 py-1.5 hover:text-[#A16207]'
            }
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
