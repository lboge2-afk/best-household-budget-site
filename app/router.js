// HearthLedger router: hash routes, one page per section. Every page
// is reached by a link in the nav, and the nav always shows where you
// are. Unknown hashes land on the dashboard instead of a blank page.

import { renderDashboard, renderTransactions, renderBudgets, renderCharts, renderBills, renderGoals } from './views.js';

export const ROUTES = [
  { hash: '#/dashboard', label: 'Dashboard', render: renderDashboard },
  { hash: '#/transactions', label: 'Transactions', render: renderTransactions },
  { hash: '#/budgets', label: 'Budgets', render: renderBudgets },
  { hash: '#/charts', label: 'Charts', render: renderCharts },
  { hash: '#/bills', label: 'Bills', render: renderBills },
  { hash: '#/goals', label: 'Goals', render: renderGoals },
];

let editingTxId = null;

export function setEditingTxId(id) { editingTxId = id; }
export function getEditingTxId() { return editingTxId; }

export function currentRoute() {
  const hash = location.hash || '#/dashboard';
  return ROUTES.find((r) => r.hash === hash) || ROUTES[0];
}

export function renderCurrent(viewEl, navEl) {
  const route = currentRoute();
  viewEl.innerHTML = route.render(editingTxId);
  for (const a of navEl.querySelectorAll('a')) {
    a.classList.toggle('active', a.getAttribute('href') === route.hash);
    if (a.getAttribute('href') === route.hash) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
}
