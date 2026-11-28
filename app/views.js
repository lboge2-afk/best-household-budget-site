// Cookie Jar views: one render function per page. Each returns an
// HTML string built from the store, so every page always agrees with
// the same numbers. No view reads data.js directly; everything flows
// through the store's computed helpers.

import { store } from './store.js';
import { money, moneyWhole, monthDay, monthDayYear, daysLeftInMonth, percent } from './format.js';
import { donutChart, trendBars, budgetBars, goalRing, compareBars } from './charts.js';
import { CATEGORIES, TIPS } from './data.js';

export const txFilter = { q: '', category: 'all', kind: 'all' };

// The transactions the table is currently showing, after the filters.
// The Export CSV button downloads exactly these rows.
export function currentFiltered() {
  const all = store.transactions();
  const q = txFilter.q.trim().toLowerCase();
  return all.filter((t) => {
    if (txFilter.category !== 'all' && t.category !== txFilter.category) return false;
    if (txFilter.kind === 'spending' && t.amount >= 0) return false;
    if (txFilter.kind === 'income' && t.amount < 0) return false;
    if (q && !t.desc.toLowerCase().includes(q) && !categoryOf(t.category).label.toLowerCase().includes(q)) return false;
    return true;
  });
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function categoryOf(id) {
  return CATEGORIES.find((c) => c.id === id) || { label: id, color: '#94a3b8' };
}

function statCard(label, value, sub, tone) {
  return `<div class="stat-card ${tone || ''}">
    <div class="stat-label">${label}</div>
    <div class="stat-value">${value}</div>
    <div class="stat-sub">${sub}</div>
  </div>`;
}

function sectionHead(title, sub, link) {
  return `<div class="section-head"><div><h2>${title}</h2>${sub ? `<p class="section-sub">${sub}</p>` : ''}</div>${link || ''}</div>`;
}

// The 50/30/20 bar and its labels, shared by the dashboard and the
// Budgets page. rule comes from store.rule503020().
const ruleSeg = (cls, pct) => `<div class="rule-seg ${cls}" style="width:${Math.max(0, pct)}%"></div>`;
function ruleBar(rule) {
  return `<div class="rule-bar" role="img" aria-label="50 30 20 rule">${ruleSeg('needs', rule.needs.pct)}${ruleSeg('wants', rule.wants.pct)}${ruleSeg('savings', rule.savings.pct)}${ruleSeg('unassigned', rule.unassigned.pct)}</div>
    <div class="rule-labels">
      <span><i class="sw needs"></i>Needs ${rule.needs.pct}% (guide 50%) · ${money(rule.needs.amount)}</span>
      <span><i class="sw wants"></i>Wants ${rule.wants.pct}% (guide 30%) · ${money(rule.wants.amount)}</span>
      <span><i class="sw savings"></i>Savings ${rule.savings.pct}% (guide 20%) · ${money(rule.savings.amount)}</span>
      <span><i class="sw unassigned"></i>Unassigned ${rule.unassigned.pct}% · ${money(rule.unassigned.amount)}</span>
    </div>`;
}

// ---------------- Dashboard ----------------

export function renderDashboard() {
  const income = store.income();
  const spent = store.spent();
  const setAside = store.setAside();
  const left = store.leftOver();
  const daysLeft = daysLeftInMonth(store.household.today);
  const byCat = store.spentByCategory();
  const parts = CATEGORIES.filter((c) => c.id !== 'income' && c.id !== 'savings' && byCat[c.id] > 0)
    .map((c) => ({ label: c.label, color: c.color, value: byCat[c.id] }))
    .sort((a, b) => b.value - a.value);
  const budgets = store.budgetStatus();
  const over = budgets.filter((b) => b.over);
  const dueSoon = store.billsDueSoon();
  const recent = store.transactions().filter((t) => t.amount < 0).slice(0, 6);
  const dailyPace = spent / (28 - daysLeft);
  const safeDaily = left > 0 ? left / Math.max(1, daysLeft) : 0;

  const legend = parts.slice(0, 4).map((p) => `<li><span class="dot" style="background:${p.color}"></span>${p.label}<span class="legend-amt">${money(p.value)}</span><span class="legend-pct">${percent(p.value, spent)}%</span></li>`).join('');

  const budgetMini = budgets
    .slice()
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 4)
    .map((b) => `<div class="mini-budget"><span class="mini-cat">${b.label}</span><div class="bar-track slim"><div class="bar-fill ${b.over ? 'over' : b.pct >= 85 ? 'warm' : ''}" style="width:${Math.min(100, b.pct)}%"></div></div><span class="mini-pct ${b.over ? 'over-text' : ''}">${b.pct}%</span></div>`)
    .join('');

  const billsHtml = dueSoon.length
    ? dueSoon.map((b) => `<li class="bill-line"><span><strong>${esc(b.name)}</strong><br><span class="muted">Due ${monthDay(b.due)} · ${categoryOf(b.category).label}</span></span><span class="bill-amt">${money(b.amount)}</span><button class="btn small" data-action="pay-bill" data-id="${b.id}">Mark paid</button></li>`).join('')
    : '<li class="bill-line">All November bills are paid. December bills open on the 1st.</li>';

  const recentHtml = recent.map((t) => {
    const c = categoryOf(t.category);
    return `<li class="tx-line"><span class="tx-date">${monthDay(t.date)}</span><span class="dot" style="background:${c.color}"></span><span class="tx-desc">${esc(t.desc)}<span class="muted"> · ${c.label}</span></span><span class="tx-amt neg">${money(t.amount)}</span></li>`;
  }).join('');

  const tipsHtml = TIPS.slice(0, 2).map((t) => `<div class="tip"><h3>${t.title}</h3><p>${t.body}</p></div>`).join('');

  // Month-over-month: November vs October, computed live. The note
  // lives in the rail, not as a full-width band.
  const cmp = store.comparison();
  const cmpUnder = cmp.delta <= 0;
  const insightNote = `<p class="insight-note">November is ${money(Math.abs(cmp.delta))} ${cmpUnder ? 'under' : 'over'} October (${cmp.deltaPct}%). <a class="link" href="#/charts">Compare months →</a></p>`;

  // The three jars: needs, wants, savings and the slack still
  // unassigned. The jars are the dashboard's hero, not a card buried
  // under the stats.
  const rule = store.rule503020();
  const jarFig = (cls, label, amount, pct, guide) => `<div class="jar-fig"><span class="jar-fig-label"><i class="sw ${cls}"></i>${label} ${pct}%</span><strong>${money(amount)}</strong><span class="muted">${guide ? `guide ${guide}%` : 'no guide — the month’s slack'}</span></div>`;
  const jarsHero = `<section class="card jars-hero">
    ${sectionHead('Three jars', 'Every November dollar lands in a jar — needs, wants, savings, or the slack that is still unassigned.', '<a class="link" href="#/budgets">How the jars are filled →</a>')}
    <div class="rule-bar big" role="img" aria-label="50 30 20 rule">${ruleSeg('needs', rule.needs.pct)}${ruleSeg('wants', rule.wants.pct)}${ruleSeg('savings', rule.savings.pct)}${ruleSeg('unassigned', rule.unassigned.pct)}</div>
    <div class="jar-figures">
      ${jarFig('needs', 'Needs', rule.needs.amount, rule.needs.pct, 50)}
      ${jarFig('wants', 'Wants', rule.wants.amount, rule.wants.pct, 30)}
      ${jarFig('savings', 'Savings', rule.savings.amount, rule.savings.pct, 20)}
      ${jarFig('unassigned', 'Unassigned', rule.unassigned.amount, rule.unassigned.pct, 0)}
    </div>
  </section>`;

  // The month's figures as a plain ledger list down a narrow rail —
  // no four-across stat cards on this page.
  const railRow = (label, value, sub, tone) => `<div class="rail-row"><span class="rail-left"><span class="rail-label">${label}</span><span class="rail-sub">${sub}</span></span><span class="rail-value ${tone || ''}">${value}</span></div>`;
  const railHtml = `<aside class="rail card">
    <h2>The month in numbers</h2>
    <div class="rail-list">
      ${railRow('Income', money(income), 'Nadia $4,850 · Marcus $5,200', 'good')}
      ${railRow('Spent', money(spent), `${moneyWhole(dailyPace)} a day so far`, '')}
      ${railRow('Set aside', money(setAside), 'Emergency fund transfers', 'good')}
      ${railRow('Left to spend', money(left), `${moneyWhole(safeDaily)} a day is safe for ${daysLeft} days`, left < 0 ? 'bad' : 'good')}
    </div>
    ${insightNote}
  </aside>`;

  // Compact goals strip: one mini ring per goal.
  const goals = store.goals();
  const goalMini = (g) => {
    const pct = Math.round((g.saved / g.target) * 100);
    return `<a class="goal-mini" href="#/goals">${goalRing(g.saved, g.target, 40)}<span class="goal-mini-body"><strong>${esc(g.name)}</strong><span>${money(g.saved)} of ${money(g.target)} · ${pct}%</span></span></a>`;
  };
  const goalsHtml = `<section class="card">
    ${sectionHead('Jars on the shelf', 'Three goals, one habit', '<a class="link" href="#/goals">All goals →</a>')}
    <div class="goal-strip">${goals.map(goalMini).join('')}</div>
  </section>`;

  return `
  <div class="page-head">
    <div><h1>November, sorted into jars.</h1><p class="page-sub">The Bennett household · Denver · ${daysLeft} days left in the month · ${store.transactions().length} transactions recorded</p></div>
    <a class="btn primary" href="#/transactions">+ Add transaction</a>
  </div>

  ${jarsHero}

  <div class="dash-main">
    ${railHtml}

    <section class="card">
      ${sectionHead('Where the money went', 'Spending by category, November', '<a class="link" href="#/charts">All charts →</a>')}
      <div class="donut-wrap">${donutChart(parts, spent, 120)}
        <ul class="legend">${legend}</ul>
      </div>
    </section>

    <section class="card">
      ${sectionHead('Budget health', over.length ? `${over.length} categor${over.length > 1 ? 'ies' : 'y'} over budget` : 'Every category on track', 'Limits vs actual spending', '<a class="link" href="#/budgets">All budgets →</a>')}
      ${budgetMini}
      <p class="muted">${over.length ? `${over[0].label} ran ${money(over[0].used - over[0].limit)} over with ${daysLeft} days left — the one red flag this month.` : `Every category is inside its limit with ${daysLeft} days to go.`}</p>
    </section>
  </div>

  <div class="grid-2">
    ${goalsHtml}

    <section class="card">
      ${sectionHead('Bills coming up', `${dueSoon.length} unpaid · ${money(store.billsDueSoon().reduce((s, b) => s + b.amount, 0))} due before December`, '<a class="link" href="#/bills">All bills →</a>')}
      <ul class="clean-list">${billsHtml}</ul>
    </section>
  </div>

  <section class="card">
    ${sectionHead('Latest spending', 'Most recent transactions', '<a class="link" href="#/transactions">All transactions →</a>')}
    <ul class="clean-list latest-two">${recentHtml}</ul>
  </section>

  <section class="card">
    ${sectionHead('Worth knowing', 'Two things the numbers are saying this week')}
    <div class="tips">${tipsHtml}</div>
  </section>`;
}

// ---------------- Transactions ----------------

function txRow(t, editing) {
  const c = categoryOf(t.category);
  if (editing === t.id) {
    return `<tr class="editing"><td colspan="5">
      <form class="edit-form" data-edit-form="${t.id}">
        <input name="desc" value="${esc(t.desc)}" required maxlength="80" aria-label="Description">
        <input name="amount" type="number" step="0.01" value="${t.amount}" required aria-label="Amount">
        <select name="category" aria-label="Category">${CATEGORIES.filter((x) => x.id !== 'income').map((x) => `<option value="${x.id}" ${x.id === t.category ? 'selected' : ''}>${x.label}</option>`).join('')}</select>
        <input name="date" type="date" value="${t.date}" required aria-label="Date">
        <button class="btn small primary" type="submit">Save</button>
        <button class="btn small" type="button" data-action="cancel-edit">Cancel</button>
      </form>
    </td></tr>`;
  }
  return `<tr>
    <td class="tx-date">${new Date(t.date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}, ${monthDay(t.date)}</td>
    <td><span class="dot" style="background:${c.color}"></span> ${esc(t.desc)}</td>
    <td><span class="chip">${c.label}</span></td>
    <td class="tx-amt ${t.amount < 0 ? 'neg' : 'pos'}">${money(t.amount)}</td>
    <td class="row-actions"><button class="btn tiny" data-action="edit-tx" data-id="${t.id}">Edit</button> <button class="btn tiny danger" data-action="del-tx" data-id="${t.id}">Delete</button></td>
  </tr>`;
}

export function renderTransactions(editingId) {
  const all = store.transactions();
  const filtered = currentFiltered();
  const spentShown = filtered.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);
  const incomeShown = filtered.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);

  return `
  <div class="page-head">
    <div><h1>Transactions</h1><p class="page-sub">${filtered.length} of ${all.length} shown · ${money(incomeShown)} in · ${money(spentShown)} out</p></div>
    <div class="head-actions"><button class="btn" data-action="export-csv">Export CSV</button><button class="btn" data-action="reset-all">Reset my changes</button></div>
  </div>

  <section class="card">
    <h2>Add a transaction</h2>
    <form class="add-form" data-add-form>
      <input name="desc" placeholder="What was it? e.g. GreenMart — weekly shop" required maxlength="80" aria-label="Description">
      <input name="amount" type="number" step="0.01" min="0.01" placeholder="Amount" required aria-label="Amount">
      <select name="category" aria-label="Category">${CATEGORIES.filter((c) => c.id !== 'income').map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select>
      <select name="kind" aria-label="Type"><option value="spending">Spending</option><option value="income">Income</option></select>
      <input name="date" type="date" value="2026-11-28" required aria-label="Date">
      <button class="btn primary" type="submit">Add it</button>
    </form>
    <p class="muted">Adding a transaction updates the dashboard, the charts and the budgets at once — try it.</p>
  </section>

  <section class="card">
    <div class="filters">
      <input id="tx-search" type="search" placeholder="Search transactions…" value="${esc(txFilter.q)}" aria-label="Search">
      <select id="tx-category" aria-label="Filter by category">
        <option value="all">All categories</option>
        ${CATEGORIES.map((c) => `<option value="${c.id}" ${txFilter.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}
      </select>
      <select id="tx-kind" aria-label="Filter by type">
        <option value="all" ${txFilter.kind === 'all' ? 'selected' : ''}>Spending &amp; income</option>
        <option value="spending" ${txFilter.kind === 'spending' ? 'selected' : ''}>Spending only</option>
        <option value="income" ${txFilter.kind === 'income' ? 'selected' : ''}>Income only</option>
      </select>
    </div>
    <div class="table-wrap"><table class="tx-table">
      <thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${filtered.map((t) => txRow(t, editingId)).join('') || '<tr><td colspan="5" class="muted">Nothing matches those filters.</td></tr>'}</tbody>
    </table></div>
  </section>`;
}

// ---------------- Budgets ----------------

export function renderBudgets() {
  const status = store.budgetStatus();
  const totalLimit = status.reduce((s, b) => s + b.limit, 0);
  const totalUsed = status.reduce((s, b) => s + b.used, 0);
  const over = status.filter((b) => b.over);
  const totalLeft = totalLimit - totalUsed;
  const rule = store.rule503020();
  return `
  <div class="page-head">
    <div><h1>Budgets</h1><p class="page-sub">November limits, set on the 1st — ${money(totalUsed)} of ${money(totalLimit)} used · ${money(totalLeft)} left overall</p></div>
  </div>
  <div class="stats">
    ${statCard('Total budget', money(totalLimit), '11 categories, November', '')}
    ${statCard('Used so far', money(totalUsed), `${percent(totalUsed, totalLimit)}% of the month's plan`, '')}
    ${statCard('Over budget', over.length ? money(over.reduce((s, b) => s + (b.used - b.limit), 0)) : '$0.00', over.length ? over.map((b) => b.label).join(', ') : 'Nothing over — nice work', over.length ? 'bad' : 'good')}
    ${statCard('Left overall', money(totalLeft), 'Across all categories', 'good')}
  </div>
  <section class="card">
    ${sectionHead('Every category', 'Bars fill as spending lands; red means over the limit. Each row is tagged Need, Want or Saving for the 50/30/20 check below.')}
    <div class="budget-list">${budgetBars(status)}</div>
  </section>
  <section class="card rule-card">
    ${sectionHead('The 50/30/20 check', `Needs, wants and savings as a share of November's ${money(rule.income)} income`)}
    ${ruleBar(rule)}
    <p>The rule is a guide, not a law: 50% of take-home pay for needs, 30% for wants, 20% for savings. This month the Bennetts sit at ${rule.needs.pct}% needs, ${rule.wants.pct}% wants and ${rule.savings.pct}% savings — needs are comfortably under the line because rent is fixed and the cars are paid off, and wants run light because most fun this month was free or cheap: the soccer league, the book fair, one concert. The ${rule.unassigned.pct}% still unassigned is not missing money; it is the month's slack, and at month's end it rolls into the emergency fund.</p>
    <p class="muted">If needs ever cross 50%, the fix is not a stricter grocery budget — it is the housing line. Rent is $2,035 of the $3,884.13 needs total; everything else combined is smaller than the rent alone.</p>
  </section>
  <section class="card">
    <h2>How the Bennetts fill their jars</h2>
    <p>Every month starts the same way: rent and the fixed bills first, then groceries and transport from the last three months' average, then a firm number for fun — dining, entertainment and shopping share one $800 pot, and when one runs over, the others tighten. Savings is a budget too: $1,500 moves out on payday before anything else can claim it.</p>
    <p class="muted">Budgets are limits, not targets. Coming in under is the win; the leftover rolls into the emergency fund at month's end.</p>
  </section>`;
}

// ---------------- Charts ----------------

export function renderCharts() {
  const spent = store.spent();
  const byCat = store.spentByCategory();
  const parts = CATEGORIES.filter((c) => c.id !== 'income' && c.id !== 'savings' && byCat[c.id] > 0)
    .map((c) => ({ label: c.label, color: c.color, value: byCat[c.id] }))
    .sort((a, b) => b.value - a.value);
  const trend = store.monthlyTrend();
  const avgSpent = trend.reduce((s, m) => s + m.spent, 0) / trend.length;
  const nov = trend[trend.length - 1];
  const bestMonth = trend.slice().sort((a, b) => a.spent - b.spent)[0];
  const dearestMonth = trend.slice().sort((a, b) => b.spent - a.spent)[0];
  const cmp = store.comparison();

  const rows = parts.map((p) => `<tr><td><span class="dot" style="background:${p.color}"></span> ${p.label}</td><td class="num">${money(p.value)}</td><td class="num">${percent(p.value, spent)}%</td></tr>`).join('');

  const cmpRows = cmp.rows.map((r) => `<tr><td><span class="dot" style="background:${r.color}"></span> ${r.label}</td><td class="num">${money(r.oct)}</td><td class="num">${money(r.nov)}</td><td class="num ${r.delta <= 0 ? 'good-text' : 'over-text'}">${r.delta <= 0 ? '−' : '+'}${money(Math.abs(r.delta))} (${r.deltaPct}%)</td></tr>`).join('');

  const risers = cmp.rows.filter((r) => r.delta > 0);
  const riseNote = risers.length === 0
    ? 'Nothing rose — every category is at or under October.'
    : risers.length === 1
      ? `Only ${risers[0].label} rose (+${money(risers[0].delta)}).`
      : `${risers.map((r) => r.label).join(' and ')} rose.`;
  const housingRow = cmp.rows.find((r) => r.category === 'housing');

  return `
  <div class="page-head">
    <div><h1>Charts</h1><p class="page-sub">Six months of the household, side by side</p></div>
  </div>
  <div class="stats">
    ${statCard('November spending', money(spent), `${money(Math.round(avgSpent - spent))} under the 6-month average`, 'good')}
    ${statCard('6-month average', money(Math.round(avgSpent)), 'Jun–Nov 2026', '')}
    ${statCard('Cheapest month', `${bestMonth.label} · ${money(bestMonth.spent)}`, 'Lowest spending of the six months', '')}
    ${statCard('Income, steady', money(10050), 'Same every month this half', '')}
  </div>
  <div class="grid-2">
    <section class="card">
      ${sectionHead('Spending by category', 'November 2026')}
      <div class="donut-wrap">${donutChart(parts, spent)}
        <ul class="legend">${parts.map((p) => `<li><span class="dot" style="background:${p.color}"></span>${p.label}<span class="legend-amt">${money(p.value)}</span><span class="legend-pct">${percent(p.value, spent)}%</span></li>`).join('')}</ul>
      </div>
      <div class="table-wrap"><table class="tx-table"><thead><tr><th>Category</th><th class="num">Spent</th><th class="num">Share</th></tr></thead><tbody>${rows}</tbody></table></div>
    </section>
    <section class="card">
      ${sectionHead('Income vs spending', 'June – November 2026')}
      ${trendBars(trend)}
      <p class="muted">The dearest month was ${dearestMonth.label} at ${money(dearestMonth.spent)}; the cheapest was ${bestMonth.label} at ${money(bestMonth.spent)}. August's spike was back-to-school for Eli and Wren plus the car service.</p>
      <p>November's surplus is ${money(nov.income - nov.spent - store.setAside())} after the $1,500 savings transfer. That is the money that quietly becomes next month's headroom.</p>
    </section>
  </div>
  <section class="card">
    ${sectionHead('November vs October', `Same categories, one month apart — November is ${money(Math.abs(cmp.delta))} ${cmp.delta <= 0 ? 'under' : 'over'} October (${cmp.deltaPct}%)`, '')}
    ${compareBars(cmp.rows)}
    <div class="table-wrap"><table class="tx-table"><thead><tr><th>Category</th><th class="num">October</th><th class="num">November</th><th class="num">Change</th></tr></thead><tbody>${cmpRows}<tr><td><strong>Total</strong></td><td class="num"><strong>${money(cmp.octTotal)}</strong></td><td class="num"><strong>${money(cmp.novTotal)}</strong></td><td class="num ${cmp.delta <= 0 ? 'good-text' : 'over-text'}"><strong>${cmp.delta <= 0 ? '−' : '+'}${money(Math.abs(cmp.delta))} (${cmp.deltaPct}%)</strong></td></tr></tbody></table></div>
    <p class="muted">October ran hot on purpose: five weekends of groceries, fall clothes, and the kids' soccer season. November's drop is not a diet — it is October coming back down to normal. ${riseNote} Housing was flat at ${money(housingRow.nov)} both months, rent being rent.</p>
  </section>`;
}

// ---------------- Bills ----------------

export function renderBills() {
  const bills = store.bills();
  const dueSoon = store.billsDueSoon();
  const paid = bills.filter((b) => b.paid);
  const unpaid = bills.filter((b) => !b.paid);
  const dueTotal = unpaid.reduce((s, b) => s + b.amount, 0);
  const paidTotal = store.billsPaidTotal();

  const billRow = (b, showPay) => `<li class="bill-line">
    <span><strong>${esc(b.name)}</strong><br><span class="muted">Due ${monthDayYear(b.due)} · ${categoryOf(b.category).label}${b.autopay ? ' · Autopay' : ''}</span></span>
    <span class="bill-amt">${money(b.amount)}</span>
    ${showPay ? `<button class="btn small" data-action="pay-bill" data-id="${b.id}">Mark paid</button>` : `<span class="paid-badge">Paid ✓</span><button class="btn tiny" data-action="unpay-bill" data-id="${b.id}">Undo</button>`}
  </li>`;

  return `
  <div class="page-head">
    <div><h1>Bills &amp; recurring</h1><p class="page-sub">${unpaid.length} unpaid · ${money(dueTotal)} still to go out in November · ${money(paidTotal)} already paid</p></div>
  </div>
  <div class="stats">
    ${statCard('Still to pay', money(dueTotal), unpaid.length ? `${unpaid.length} bill${unpaid.length > 1 ? 's' : ''} left` : 'All clear', unpaid.length ? '' : 'good')}
    ${statCard('Paid this month', money(paidTotal), `${paid.length} of ${bills.length} bills settled`, 'good')}
    ${statCard('Autopay', money(bills.filter((b) => b.autopay).reduce((s, b) => s + b.amount, 0)), `${bills.filter((b) => b.autopay).length} bills on autopay`, '')}
    ${statCard('Next due', dueSoon.length ? `${monthDay(dueSoon[0].due)} · ${money(dueSoon[0].amount)}` : 'None', dueSoon.length ? dueSoon[0].name : 'December opens on the 1st', '')}
  </div>
  <section class="card">
    ${sectionHead('Due soon', 'Unpaid bills, nearest first. Mark one paid and the dashboard updates.')}
    <ul class="clean-list">${unpaid.length ? unpaid.sort((a, b) => (a.due < b.due ? -1 : 1)).map((b) => billRow(b, true)).join('') : '<li class="bill-line">Nothing unpaid — every November bill is settled.</li>'}</ul>
  </section>
  <section class="card">
    ${sectionHead('Paid in November', 'Settled bills, with the dates they went out')}
    <ul class="clean-list">${paid.map((b) => billRow(b, false)).join('')}</ul>
  </section>`;
}

// ---------------- Goals ----------------

export function renderGoals() {
  const goals = store.goals();
  const totalTarget = goals.reduce((s, g) => s + g.target, 0);
  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);
  const cards = goals.map((g) => {
    const left = g.target - g.saved;
    return `<article class="goal-card">
      ${goalRing(g.saved, g.target)}
      <div class="goal-body">
        <h3>${esc(g.name)}</h3>
        <p>${esc(g.note)}</p>
        <div class="goal-nums"><strong>${money(g.saved)}</strong> of ${money(g.target)} · <span class="${left <= 0 ? 'good-text' : ''}">${money(left)} to go</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round((g.saved / g.target) * 100))}%"></div></div>
        <div class="goal-foot"><span class="muted">Target: ${monthDayYear(g.deadline)}</span>
        <form class="goal-form" data-goal-form="${g.id}"><span class="muted">$</span><input name="amount" type="number" min="1" step="1" placeholder="Add funds" required aria-label="Amount to add"><button class="btn small primary" type="submit">Add</button></form></div>
      </div>
    </article>`;
  }).join('');

  return `
  <div class="page-head">
    <div><h1>Goals &amp; savings</h1><p class="page-sub">${money(totalSaved)} saved toward ${money(totalTarget)} across ${goals.length} goals · ${percent(totalSaved, totalTarget)}% of the way there</p></div>
  </div>
  <div class="stats">
    ${statCard('Total saved', money(totalSaved), 'Across all three goals', 'good')}
    ${statCard('Emergency fund', money(goals[0].saved), `${percent(goals[0].saved, goals[0].target)}% of $12,000`, 'good')}
    ${statCard('Big Island trip', money(goals[1].saved), `${percent(goals[1].saved, goals[1].target)}% of $3,500`, '')}
    ${statCard('Next car', money(goals[2].saved), `${percent(goals[2].saved, goals[2].target)}% of $9,000`, '')}
  </div>
  <div class="goal-grid">${cards}</div>
  <section class="card">
    <h2>How saving works here</h2>
    <p>On every payday, $750 moves to the emergency fund before anything else is spent — pay yourself first, then live on the rest. When a goal is fully funded, its monthly $750 rolls to the next goal on the list, so the habit never stops, it just changes address. Adding funds above with the little form updates the ring, the bar and the totals immediately.</p>
  </section>`;
}
