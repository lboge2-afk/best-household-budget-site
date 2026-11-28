// HearthLedger bootstrap: wire the shell, the router and every
// control. All clicks and submits on the page go through one delegated
// handler, so pages rendered later still work without rebinding.

import { store } from './store.js';
import { renderCurrent, setEditingTxId, getEditingTxId } from './router.js';
import { txFilter, currentFiltered } from './views.js';
import { transactionsCSV } from './format.js';

const view = document.getElementById('view');
const nav = document.getElementById('nav');

function rerender() {
  renderCurrent(view, nav);
}

function rerenderKeepFilters() {
  // Re-rendering the transactions page rebuilds the filter inputs, so
  // restore the user's text and selections before focus is lost.
  const active = document.activeElement;
  const activeId = active && active.id;
  const selStart = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
  rerender();
  if (activeId) {
    const el = document.getElementById(activeId);
    if (el) {
      el.focus();
      if (selStart !== null && typeof el.setSelectionRange === 'function') {
        try { el.setSelectionRange(selStart, selStart); } catch { /* number inputs */ }
      }
    }
  }
}

window.addEventListener('hashchange', () => {
  setEditingTxId(null);
  rerender();
});

view.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  if (action === 'pay-bill') { store.setBillPaid(id, true); rerender(); }
  if (action === 'unpay-bill') { store.setBillPaid(id, false); rerender(); }
  if (action === 'del-tx') {
    if (window.confirm('Delete this transaction?')) { store.deleteTransaction(id); rerender(); }
  }
  if (action === 'edit-tx') { setEditingTxId(id); rerender(); }
  if (action === 'cancel-edit') { setEditingTxId(null); rerender(); }
  if (action === 'reset-all') {
    if (window.confirm('Undo all my changes and go back to the November seed data?')) {
      store.resetAll();
      txFilter.q = ''; txFilter.category = 'all'; txFilter.kind = 'all';
      setEditingTxId(null);
      rerender();
    }
  }
  if (action === 'export-csv') {
    const csv = transactionsCSV(currentFiltered());
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hearthledger-transactions.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});

view.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const form = ev.target;
  if (form.hasAttribute('data-add-form')) {
    const data = new FormData(form);
    const kind = data.get('kind');
    let amount = Math.abs(parseFloat(data.get('amount')));
    if (kind === 'spending') amount = -amount;
    store.addTransaction({
      date: data.get('date'),
      desc: String(data.get('desc')).trim(),
      category: data.get('category'),
      amount,
    });
    setEditingTxId(null);
    rerender();
    document.querySelector('[data-add-form] input')?.focus();
  }
  if (form.hasAttribute('data-edit-form')) {
    const data = new FormData(form);
    store.editTransaction(form.dataset.editForm, {
      desc: String(data.get('desc')).trim(),
      amount: parseFloat(data.get('amount')),
      category: data.get('category'),
      date: data.get('date'),
    });
    setEditingTxId(null);
    rerender();
  }
  if (form.hasAttribute('data-goal-form')) {
    const data = new FormData(form);
    const amount = parseFloat(data.get('amount'));
    if (amount > 0) store.addToGoal(form.dataset.goalForm, amount);
    rerender();
  }
});

view.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.id === 'tx-search') { txFilter.q = el.value; rerenderKeepFilters(); }
  if (el.id === 'tx-category') { txFilter.category = el.value; rerender(); }
  if (el.id === 'tx-kind') { txFilter.kind = el.value; rerender(); }
});

document.getElementById('reset-all-link')?.addEventListener('click', (ev) => {
  ev.preventDefault();
  if (window.confirm('Undo all my changes and go back to the November seed data?')) {
    store.resetAll();
    txFilter.q = ''; txFilter.category = 'all'; txFilter.kind = 'all';
    setEditingTxId(null);
    rerender();
  }
});

if (!location.hash) location.hash = '#/dashboard';
rerender();
