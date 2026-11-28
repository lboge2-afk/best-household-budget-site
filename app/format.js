// Money and date formatting for HearthLedger. One job: turn numbers
// and ISO dates into the strings the views show. No other module
// formats money or dates; everything goes through here so the site
// reads the same on every page.

export function money(amount) {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return sign + '$' + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function moneyWhole(amount) {
  const sign = amount < 0 ? '-' : '';
  return sign + '$' + Math.abs(Math.round(amount)).toLocaleString('en-US');
}

export function percent(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function monthDay(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${MONTH_NAMES[m - 1].slice(0, 3)} ${d}`;
}

export function monthDayYear(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}

export function monthName(isoMonth) {
  const [y, m] = isoMonth.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function dayOfWeek(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function daysLeftInMonth(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return last - d;
}

// Transactions as CSV text (Date, Description, Category, Amount), with
// proper quoting. The Transactions page's Export button downloads
// exactly this string, so the file always matches the table on screen.
export function transactionsCSV(rows) {
  const cell = (v) => {
    const s = String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lines = ['Date,Description,Category,Amount'];
  for (const t of rows) {
    lines.push([t.date, t.desc, t.category, t.amount.toFixed(2)].map(cell).join(','));
  }
  return lines.join('\n') + '\n';
}
