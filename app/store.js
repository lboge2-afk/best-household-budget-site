// HearthLedger store: the single source of truth for household money.
// Seed data comes from data.js; the user's own changes (added or edited
// transactions, paid bills, goal contributions) are kept in localStorage
// under one key and merged on top of the seed. Every view reads through
// the computed helpers here, never through the raw arrays, so a change
// in one place updates the dashboard, the charts and the budgets together.

import { HOUSEHOLD, TRANSACTIONS, INCOME, BUDGETS, BILLS, GOALS, PAST_MONTHS, CATEGORIES } from './data.js';

const STORAGE_KEY = 'hearthledger-v1';

function loadStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { added: [], edited: {}, deleted: [], billsPaid: {}, goalAdded: {} };
    const parsed = JSON.parse(raw);
    return {
      added: Array.isArray(parsed.added) ? parsed.added : [],
      edited: parsed.edited || {},
      deleted: Array.isArray(parsed.deleted) ? parsed.deleted : [],
      billsPaid: parsed.billsPaid || {},
      goalAdded: parsed.goalAdded || {},
    };
  } catch {
    return { added: [], edited: {}, deleted: [], billsPaid: {}, goalAdded: {} };
  }
}

function saveStored(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* private mode: keep working in memory */ }
}

let stored = loadStored();

function allTransactions() {
  const base = [...TRANSACTIONS, ...INCOME]
    .filter((t) => !stored.deleted.includes(t.id))
    .map((t) => (stored.edited[t.id] ? { ...t, ...stored.edited[t.id] } : t));
  return [...base, ...stored.added].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function allBills() {
  return BILLS.map((b) => (stored.billsPaid[b.id] !== undefined ? { ...b, paid: stored.billsPaid[b.id] } : b));
}

function allGoals() {
  return GOALS.map((g) => ({ ...g, saved: g.saved + (stored.goalAdded[g.id] || 0) }));
}

export const store = {
  household: HOUSEHOLD,
  categories: CATEGORIES,

  transactions() { return allTransactions(); },

  income() {
    return allTransactions().filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  },

  // Money actually spent this month (savings transfers are set aside, not spent).
  spent() {
    return allTransactions()
      .filter((t) => t.amount < 0 && t.category !== 'savings')
      .reduce((s, t) => s - t.amount, 0);
  },

  setAside() {
    return allTransactions()
      .filter((t) => t.amount < 0 && t.category === 'savings')
      .reduce((s, t) => s - t.amount, 0);
  },

  leftOver() {
    return this.income() - this.spent() - this.setAside();
  },

  spentByCategory() {
    const out = {};
    for (const c of CATEGORIES) out[c.id] = 0;
    for (const t of allTransactions()) {
      if (t.amount < 0) out[t.category] = (out[t.category] || 0) + -t.amount;
    }
    return out;
  },

  budgetStatus() {
    const spent = this.spentByCategory();
    return BUDGETS.map((b) => {
      const cat = CATEGORIES.find((c) => c.id === b.category);
      const used = spent[b.category] || 0;
      return {
        category: b.category,
        label: cat ? cat.label : b.category,
        color: cat ? cat.color : '#64748b',
        limit: b.limit,
        used,
        left: b.limit - used,
        pct: b.limit ? Math.round((used / b.limit) * 100) : 0,
        over: used > b.limit,
      };
    });
  },

  bills() { return allBills(); },

  billsDueSoon() {
    const today = HOUSEHOLD.today;
    return allBills()
      .filter((b) => !b.paid && b.due >= today)
      .sort((a, b) => (a.due < b.due ? -1 : 1));
  },

  billsPaidTotal() {
    return allBills().filter((b) => b.paid).reduce((s, b) => s + b.amount, 0);
  },

  goals() { return allGoals(); },

  // Six-month trend: history from the seed, November computed live.
  monthlyTrend() {
    const series = PAST_MONTHS.map((m) => ({ ...m }));
    series.push({
      month: HOUSEHOLD.monthKey,
      label: 'Nov',
      income: this.income(),
      spent: this.spent(),
    });
    return series;
  },

  topCategory() {
    const spent = this.spentByCategory();
    let best = null;
    for (const c of CATEGORIES) {
      if (c.id === 'savings' || c.id === 'income') continue;
      if (!best || (spent[c.id] || 0) > (spent[best.id] || 0)) best = c;
    }
    return { category: best, amount: spent[best.id] || 0 };
  },

  addTransaction(tx) {
    const id = 'u-' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
    stored.added.push({ ...tx, id });
    saveStored(stored);
    return id;
  },

  editTransaction(id, patch) {
    const isAdded = stored.added.find((t) => t.id === id);
    if (isAdded) {
      Object.assign(isAdded, patch);
    } else {
      stored.edited[id] = { ...(stored.edited[id] || {}), ...patch };
    }
    saveStored(stored);
  },

  deleteTransaction(id) {
    const idx = stored.added.findIndex((t) => t.id === id);
    if (idx >= 0) stored.added.splice(idx, 1);
    else if (!stored.deleted.includes(id)) stored.deleted.push(id);
    saveStored(stored);
  },

  setBillPaid(id, paid) {
    stored.billsPaid[id] = paid;
    saveStored(stored);
  },

  addToGoal(id, amount) {
    stored.goalAdded[id] = (stored.goalAdded[id] || 0) + amount;
    saveStored(stored);
  },

  resetAll() {
    stored = { added: [], edited: {}, deleted: [], billsPaid: {}, goalAdded: {} };
    saveStored(stored);
  },
};
