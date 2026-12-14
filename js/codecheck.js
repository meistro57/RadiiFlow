// filename: js/codecheck.js
// Screening checks for a spiral stair against the chosen code basis.
// Screening only — not engineering. Structure, connections, anchorage and the
// supporting floor are out of scope and say so.
//
// Returns [{ level: 'pass' | 'warn' | 'fail', title, detail, group }].

import { CODE_BASES } from './data/rates.js';
import { depthAt, clearWidth, balusterGap } from './spiral.js';
import { ftIn, inch } from './util.js';

export function codeBasis(code) { return CODE_BASES[code] || CODE_BASES.IRC; }

export function codeCheck(L, M, code) {
  const B = codeBasis(code);
  const out = [];
  const add = (ok, title, detail, group = 'Stair', soft = false) => out.push({ level: ok ? 'pass' : soft ? 'warn' : 'fail', title, detail, group });

  add(L.riser <= B.riserMax + 1e-6, 'Riser height', `${inch(L.riser)} (${L.n} risers) — max ${inch(B.riserMax)}`);

  const cw = clearWidth(L);
  add(cw >= B.width - 1e-6, 'Clear width', `${inch(cw)} ${L.hub ? 'hub' : 'column'} face to inside of rail — min ${inch(B.width)}`);

  if (B.tread.at === 'walkline') {
    const rw = L.rn + 12;
    add(rw <= B.tread.walklineMaxR + 1e-6, 'Walkline radius', `${inch(rw)} (12" out from the narrow edge) — max ${inch(B.tread.walklineMaxR)}`);
    const d = depthAt(L, rw);
    add(d >= B.tread.min - 1e-6, 'Tread depth at walkline', `${inch(d)} — min ${inch(B.tread.min)}`);
  } else {
    const d = depthAt(L, L.rn + 12);
    add(d >= B.tread.min - 1e-6, 'Tread depth 12" from narrow edge', `${inch(d)} — min ${inch(B.tread.min)}`);
  }

  const hd = L.headroom.min;
  if (isFinite(hd)) add(hd >= B.headroom - 1e-6, 'Headroom', `${ftIn(hd)} ${L.headroom.landing <= L.headroom.tread ? 'under the top landing' : 'tread to tread above'} — min ${ftIn(B.headroom)}`);
  else add(true, 'Headroom', 'Less than one full turn — no tread or landing passes over another');

  add(L.railHeight >= B.rail[0] - 1e-6 && L.railHeight <= B.rail[1] + 1e-6, 'Handrail height', `${inch(L.railHeight)} above the nosing — ${inch(B.rail[0])} to ${inch(B.rail[1])}`, 'Guard');

  const gap = balusterGap(L, M.k, M.picket);
  add(gap <= B.guardOpening + 1e-6, 'Baluster opening', `${inch(gap)} clear with ${M.k} per tread — max ${inch(B.guardOpening)}`, 'Guard');

  add(L.landing.side - L.rc >= B.width - 1e-6, 'Landing width', `${inch(L.landing.side - L.rc)} clear — at least the ${inch(B.width)} stair width`, 'Landing');

  add(true, 'Treads identical', `${L.nT} treads at ${L.theta.toFixed(1)}°, all the same`, 'Stair');
  out.push({ level: 'warn', title: 'Screening only', detail: 'Column, connections, anchorage, landing framing and the supporting floor need engineering. Check the floor opening edge and local amendments.', group: 'Scope' });
  return out;
}

export const worst = (checks) => (checks.some((c) => c.level === 'fail') ? 'fail' : checks.some((c) => c.level === 'warn' && c.group !== 'Scope') ? 'warn' : 'pass');
