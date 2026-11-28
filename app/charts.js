// Hand-rolled SVG charts for Cookie Jar. No chart library: every
// chart is a small function that takes plain numbers and returns an
// inline SVG string. Donut for spending by category, bars for the
// six-month trend, and a savings line for goal progress.

import { money, moneyWhole } from './format.js';

function polar(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arcPath(cx, cy, r, startAngle, endAngle) {
  const [sx, sy] = polar(cx, cy, r, startAngle);
  const [ex, ey] = polar(cx, cy, r, endAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

// Donut of spending by category. parts: [{label, color, value}].
export function donutChart(parts, total, size = 220) {
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 6;
  // Small donuts get a thinner ring so the centre total clears it: the
  // 120px dashboard donut's hole was 52px wide while "$4,708" needs
  // ~52px at 18px, so the total sat on the ring. At 120px the hole is
  // now 72px and the total is set at 15px (~45px wide).
  const rInner = size <= 160 ? size / 2 - 24 : size / 2 - 34;
  const filtered = parts.filter((p) => p.value > 0);
  let angle = 0;
  let arcs = '';
  for (const p of filtered) {
    const sweep = (p.value / total) * 360;
    if (sweep <= 0) continue;
    if (sweep >= 359.9) {
      arcs += `<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="none" stroke="${p.color}" stroke-width="${rOuter - rInner}"/>`;
    } else {
      const [x1, y1] = polar(cx, cy, (rOuter + rInner) / 2, angle);
      const [x2, y2] = polar(cx, cy, (rOuter + rInner) / 2, angle + sweep);
      const large = sweep > 180 ? 1 : 0;
      arcs += `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${(rOuter + rInner) / 2} ${(rOuter + rInner) / 2} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${p.color}" stroke-width="${rOuter - rInner}"/>`;
    }
    angle += sweep;
  }
  const small = size <= 160 ? ' small' : '';
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category" class="chart-svg">${arcs}
    <text x="${cx}" y="${cy - 6}" text-anchor="middle" class="donut-total${small}">${moneyWhole(total)}</text>
    <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="donut-label${small}">${size <= 160 ? 'in Nov' : 'spent in Nov'}</text>
  </svg>`;
}

// Grouped bars: monthly income vs spending for six months.
export function trendBars(months, width = 640, height = 260) {
  const padL = 52;
  const padB = 28;
  const padT = 14;
  const plotW = width - padL - 12;
  const plotH = height - padT - padB;
  const max = Math.max(...months.map((m) => Math.max(m.income, m.spent))) * 1.08;
  const n = months.length;
  const groupW = plotW / n;
  const barW = Math.min(26, (groupW - 18) / 2);
  const y = (v) => padT + plotH - (v / max) * plotH;
  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const v = (max / 1.08 / 4) * g;
    const gy = y(v);
    grid += `<line x1="${padL}" y1="${gy}" x2="${width - 12}" y2="${gy}" class="grid-line"/><text x="${padL - 8}" y="${gy + 4}" text-anchor="end" class="axis-label">${moneyWhole(v)}</text>`;
  }
  let bars = '';
  months.forEach((m, i) => {
    const gx = padL + i * groupW + groupW / 2;
    bars += `<rect x="${(gx - barW - 3).toFixed(1)}" y="${y(m.income).toFixed(1)}" width="${barW}" height="${(padT + plotH - y(m.income)).toFixed(1)}" rx="3" fill="#2f7d4f"><title>${m.label} income ${money(m.income)}</title></rect>`;
    bars += `<rect x="${(gx + 3).toFixed(1)}" y="${y(m.spent).toFixed(1)}" width="${barW}" height="${(padT + plotH - y(m.spent)).toFixed(1)}" rx="3" fill="#c2410c"><title>${m.label} spending ${money(m.spent)}</title></rect>`;
    bars += `<text x="${gx}" y="${height - 8}" text-anchor="middle" class="axis-label">${m.label}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Monthly income versus spending" class="chart-svg">${grid}${bars}</svg>
  <div class="chart-legend"><span class="legend-dot" style="background:#2f7d4f"></span> Income <span class="legend-dot" style="background:#c2410c"></span> Spending</div>`;
}

// Horizontal bars for budget use, one row per category. Pure HTML,
// kept here because it is a chart: rows are data, not layout.
const KIND_LABEL = { need: 'Need', want: 'Want', saving: 'Saving' };
export function budgetBars(status) {
  return status
    .map((b) => {
      const pct = Math.min(100, b.pct);
      const cls = b.over ? 'bar-fill over' : pct >= 85 ? 'bar-fill warm' : 'bar-fill';
      return `<div class="budget-row">
        <div class="budget-head"><span class="budget-cat"><span class="dot" style="background:${b.color}"></span>${b.label}</span><span class="kind-tag">${KIND_LABEL[b.kind] || ''}</span><span class="budget-nums">${money(b.used)} of ${money(b.limit)}</span></div>
        <div class="bar-track"><div class="${cls}" style="width:${pct}%"></div></div>
        <div class="budget-foot">${b.over ? `<span class="over-text">${money(-b.left)} over budget</span>` : `<span class="left-text">${money(b.left)} left · ${b.pct}% used</span>`}</div>
      </div>`;
    })
    .join('');
}

// Paired bars: November vs October spending per category, sorted by
// change. October in grey, November in the category colour; the delta
// is printed at the end of each row. rows: comparison().rows.
export function compareBars(rows, width = 640) {
  const max = Math.max(...rows.map((r) => Math.max(r.oct, r.nov)), 1);
  const labelW = 92;
  const valueW = 130;
  const barW = width - labelW - valueW;
  const rowH = 34;
  const height = rows.length * rowH + 8;
  const x = (v) => labelW + (v / max) * barW;
  let out = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="November versus October spending by category" class="chart-svg">`;
  rows.forEach((r, i) => {
    const yOct = 6 + i * rowH;
    const yNov = 17 + i * rowH;
    const octW = Math.max(2, (r.oct / max) * barW);
    const novW = Math.max(2, (r.nov / max) * barW);
    const deltaTxt = (r.delta <= 0 ? '−' : '+') + money(Math.abs(r.delta)) + ` (${r.deltaPct}%)`;
    out += `<text x="0" y="${yOct + 9}" class="axis-label compare-label">${r.label}</text>`;
    out += `<rect x="${labelW}" y="${yOct}" width="${octW.toFixed(1)}" height="8" rx="3" fill="#d6cfc2"><title>October ${r.label} ${money(r.oct)}</title></rect>`;
    out += `<rect x="${labelW}" y="${yNov}" width="${novW.toFixed(1)}" height="8" rx="3" fill="${r.color}"><title>November ${r.label} ${money(r.nov)}</title></rect>`;
    out += `<text x="${x(Math.max(r.oct, r.nov)) + 8}" y="${yNov + 8}" class="axis-label compare-delta">${deltaTxt}</text>`;
  });
  out += '</svg>';
  out += `<div class="chart-legend"><span class="legend-dot" style="background:#d6cfc2"></span> October <span class="legend-dot" style="background:#2f7d4f"></span> November</div>`;
  return out;
}

// Simple progress ring for a savings goal: a circle with a filled arc.
export function goalRing(saved, target, size = 96) {
  const pct = Math.min(100, Math.round((saved / target) * 100));
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="goal-ring" role="img" aria-label="${pct}% of goal saved">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#e7e0d4" stroke-width="9"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#059669" stroke-width="9" stroke-linecap="round"
      stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" class="ring-pct">${pct}%</text>
  </svg>`;
}
