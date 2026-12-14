// filename: js/ui/summary.js
// The right pane: sell price, fabricate-vs-kit comparison, breakdown, BOM and code checks.

import { money, num, ftIn, esc } from '../util.js';

const COLORS = { Material: '#2b6cb0', Labor: '#e0592a', Rolling: '#8b5cf6', Finish: '#6aa6e6', Field: '#a86a12', Kit: '#2d7a4b', Other: '#9aa2ac', Markup: '#1b1e22' };

export function renderSummary(p, L, M, E, checks, tab = 'breakdown') {
  const P = E.primary;
  const groups = {};
  for (const l of P.lines) groups[l.group] = (groups[l.group] || 0) + l.cost;
  groups.Markup = P.markup;
  const bar = Object.entries(groups).map(([g, v]) => `<i style="width:${(100 * v / P.total).toFixed(2)}%;background:${COLORS[g] || '#999'}" title="${esc(g)}"></i>`).join('');
  const legend = Object.entries(groups).map(([g, v]) => `<span><i class="sw" style="background:${COLORS[g] || '#999'}"></i>${esc(g === 'Markup' ? 'Markup, OH & profit' : g)}</span><span class="n">${money(v)}</span>`).join('');
  const fails = checks.filter((c) => c.level === 'fail').length;
  const t = (id, label, extra = '') => `<button role="tab" data-tab="${id}" aria-selected="${tab === id}">${label}${extra}</button>`;

  let body = '';
  if (tab === 'breakdown') {
    body = `<table class="bd">${P.lines.map((l) => `<tr><td>${esc(l.label)}<small>${esc(l.note)}</small></td><td class="n">${money(l.cost)}</td></tr>`).join('')}
      <tr><td>Overhead &amp; profit</td><td class="n">${money(P.markup)}</td></tr>
      <tr class="tot"><td>Sell price</td><td class="n">${money(P.total)}</td></tr></table>`;
  } else if (tab === 'materials') {
    const lin = M.bom.linear.map((x) => `<tr><td>${esc(x.what)}<small>${esc(x.label)} · ${x.qty} @ ${ftIn(x.len)}</small></td><td class="n">${num(x.lb, 0)} lb</td></tr>`).join('');
    const pl = M.bom.plate.map((x) => `<tr><td>${esc(x.what)}<small>${esc(x.label)} · ${x.qty} × ${num(x.sqft, 2)} sq ft</small></td><td class="n">${num(x.lb, 0)} lb</td></tr>`).join('');
    const parts = M.bom.parts.map((x) => `<tr><td>${esc(x.label)}</td><td class="n">${x.qty}</td></tr>`).join('');
    const rolled = M.rolled.map((x) => `<tr><td>${esc(x.what)}<small>${esc(x.label)} · ${ftIn(x.len)} · ${x.pieces} pc · rolled to ${ftIn(L.rail3.Rr * 2)} dia, rising ${ftIn(L.rail3.rise)} over ${L.rail3.sweep}°</small></td><td class="n">${p.pricing.rolling === 'inHouse' ? 'in-house' : 'outside'}</td></tr>`).join('');
    body = `<h4>Rolled members</h4><table class="bd">${rolled}</table>
      <h4>Linear stock</h4><table class="bd">${lin}</table>
      <h4>Plate</h4><table class="bd">${pl}</table>
      <h4>Purchased parts</h4><table class="bd">${parts}</table>
      <table class="bd"><tr class="tot"><td>Total steel</td><td class="n">${num(M.weight, 0)} lb</td></tr></table>`;
  } else {
    let last = '';
    body = `<ul class="checks">${checks.map((c) => {
      const g = c.group !== last ? `<li class="grp">${esc(c.group)}</li>` : ''; last = c.group;
      const cls = c.level === 'pass' ? 'ok' : c.level;
      return `${g}<li class="${cls}"><i class="ic">${c.level === 'pass' ? '✓' : c.level === 'fail' ? '!' : 'i'}</i><div><b>${esc(c.title)}</b><span>${esc(c.detail)}</span></div></li>`;
    }).join('')}</ul>`;
  }

  return `<div class="sum-top">
      <div class="lbl">Estimated sell price · ${P.kind === 'kit' ? 'kit buy-out' : 'fabricated'}</div>
      <div class="total">${money(P.total)}</div>
      <div class="kpis">
        <div class="kpi"><b>${money(E.perRiser)}</b><span>per riser</span></div>
        <div class="kpi"><b>${num(M.weight, 0)}</b><span>lb steel</span></div>
        <div class="kpi"><b>${num(P.hours, 1)}</b><span>hours</span></div>
      </div>
      <div class="stack">${bar}</div>
      <div class="legend">${legend}</div>
      <div class="vs" role="group" aria-label="Fabricate or buy out">
        <button data-method="fab" aria-pressed="${P.kind === 'fab'}"><span>Fabricate</span><b>${money(E.fab.total)}</b><span>${num(E.fab.hours, 1)} hr</span></button>
        <button data-method="kit" aria-pressed="${P.kind === 'kit'}"><span>Kit buy-out${E.kit.kit.oversize ? ' (over largest kit)' : ''}</span><b>${money(E.kit.total)}</b><span>${E.kit.total < E.fab.total ? `${money(E.fab.total - E.kit.total)} less` : `${money(E.kit.total - E.fab.total)} more`}</span></button>
      </div>
    </div>
    <div class="banner" style="margin:10px 14px 0">Placeholder pricing — kit prices, roller quotes and shop rates are examples. Load real numbers before bidding.</div>
    <div class="tabs" role="tablist">${t('breakdown', 'Breakdown')}${t('materials', 'Materials')}${t('code', 'Code', fails ? `<span class="cnt">${fails}</span>` : '')}</div>
    <div class="sum-body">${body}</div>`;
}
