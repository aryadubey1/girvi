// Parses the optional loan-year filter from a request query string.
//
//   ?year=2025                 -> calendar year: loan_date in [2025-01-01, 2026-01-01)
//   ?year=2025&yearType=fy     -> Indian financial year 2025-26: loan_date in [2025-04-01, 2026-04-01)
//   no year / year=all         -> no filter
//
// Returns { range: null } (no filter), { range: { start, end } } (end is exclusive),
// or { error } for invalid input.
function parseLoanYearFilter(query) {
  const { year, yearType = 'calendar' } = query || {};

  if (year === undefined || year === '' || year === 'all') {
    return { range: null };
  }

  if (yearType !== 'calendar' && yearType !== 'fy') {
    return { error: "yearType must be 'calendar' or 'fy'" };
  }

  if (!/^\d{4}$/.test(year)) {
    return { error: 'year must be a 4-digit year' };
  }

  const y = parseInt(year, 10);
  const startMonth = yearType === 'fy' ? '04' : '01';

  return {
    range: {
      start: `${y}-${startMonth}-01`,
      end: `${y + 1}-${startMonth}-01`,
    },
  };
}

module.exports = parseLoanYearFilter;
