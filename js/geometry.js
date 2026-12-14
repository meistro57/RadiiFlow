// filename: js/geometry.js
// Spiral stair layout → fabrication model: balusters per tread, bill of materials
// (linear stock, plate, purchased parts), rolled members and weights. Pure: no DOM.
//
// The model is the contract between geometry, estimate, code checks and the UI:
//   model.bom.linear  [{ key, label, len, qty, lb, what }]   len in inches, per piece
//   model.bom.plate   [{ key, label, sqft, qty, lb, what }]  sqft per piece
//   model.bom.parts   [{ role, label, qty }]
//   model.rolled      [{ key, label, len, pieces, what }]    curved members to roll
//   model.counts      { treads, balusters, pickets, posts }

import { section } from './data/rates.js';
import { balusterGap, hubSection } from './spiral.js';

export { hubSection };

const ft = (inches) => inches / 12;

/** Fewest balusters per tread that keep the outer-edge opening within the code limit. */
export function autoBalusters(L, picket, maxGap) {
  for (let k = 1; k <= 8; k++) if (balusterGap(L, k, picket) <= maxGap) return k;
  return 8;
}

export function buildModel(L, sp, basis) {
  const picket = section(sp.picket) || section('SQ3_4');
  const frame = section('L2x2x1_4');
  const post = section('TS1_5x1_5x1_8');
  const base = section('PL1_2');
  const k = +sp.balusters > 0 ? Math.round(+sp.balusters) : autoBalusters(L, picket, basis.guardOpening);
  const side = L.landing.side;
  const well = sp.wellRail !== false;
  const wellLen = well ? 4 * L.opening - 2 * side : 0; // opening perimeter less the landing's two outer edges

  const linear = [], plate = [], parts = [], rolled = [];
  const lin = (sec, len, qty, what) => { if (qty > 0 && len > 0) linear.push({ key: sec.key, label: sec.label, len, qty, lb: ft(len) * sec.lbft * qty, what }); };
  const pl = (sec, sqft, qty, what) => { if (qty > 0 && sqft > 0) plate.push({ key: sec.key, label: sec.label, sqft, qty, lb: sqft * sec.lbsf * qty, what }); };

  // column: floor to the top of the landing rail (it doubles as the landing newel)
  lin(L.col, L.ftf + L.railHeight, 1, 'Center column');
  pl(base, 1, 1, 'Base plate 12" × 12"');
  parts.push({ role: 'anchor', label: 'Base plate anchors', qty: 4 });

  // treads: pie-shaped plate + stiffener under the nosing
  const treadSqft = (L.theta / 360) * Math.PI * (L.R ** 2 - L.rn ** 2) / 144;
  pl(L.tread, treadSqft, L.nT, 'Treads');
  lin(L.stiff, L.R - L.rn, L.nT, 'Tread stiffeners (under nosing)');
  if (sp.mount === 'hub') {
    lin(L.hub, L.riser - 0.125, L.nT + 1, 'Stacked hub sleeves');
  }

  // guard on the treads: balusters + rolled helical rail
  const balLen = L.railHeight;
  lin(picket, balLen, L.nT * k, 'Tread balusters');
  const railLen = L.rail3.len + 12; // 6" extension each end
  lin(L.rail, railLen, 1, 'Helical handrail (rolled)');
  const stockIn = 21 * 12;
  rolled.push({ key: L.rail.key, label: L.rail.label, len: railLen, pieces: Math.max(1, Math.ceil(railLen / (stockIn - 12))), what: 'Helical handrail' });

  // top landing: square platform with the column at one corner
  const landSqft = (side * side - Math.PI * L.rc ** 2 / 4) / 144;
  pl(L.tread, landSqft, 1, 'Landing platform');
  lin(frame, 4 * side, 1, 'Landing frame');
  // landing rail: the radial edge that looks down into the well
  const space = Math.min(basis.guardOpening, 4) + picket.w;
  const landRail = side - L.rc;
  lin(L.rail, landRail, 1, 'Landing rail');
  lin(post, L.railHeight, 1, 'Landing rail end post');
  let pickets = Math.max(0, Math.ceil(landRail / space) - 1);
  // well rail: guard around the rest of the floor opening
  let wellPosts = 0;
  if (well) {
    wellPosts = 3 + Math.ceil(wellLen / 60); // corners + one at least every 5'-0"
    const wp = Math.max(0, Math.ceil(wellLen / space) - wellPosts);
    lin(L.rail, wellLen, 1, 'Well rail (floor opening)');
    lin(post, L.railHeight, wellPosts, 'Well rail posts');
    lin(picket, L.railHeight - 4, wp, 'Well rail pickets');
    pickets += wp;
    parts.push({ role: 'anchor', label: 'Well rail post anchors', qty: 2 * wellPosts });
  }
  lin(picket, L.railHeight - 4, Math.max(0, Math.ceil(landRail / space) - 1), 'Landing rail pickets');
  parts.push({ role: 'sleeveCap', label: 'Column cap', qty: 1 });

  const weight = linear.reduce((s, x) => s + x.lb, 0) + plate.reduce((s, x) => s + x.lb, 0);
  return {
    k, well, wellLen, landRail, picket,
    bom: { linear, plate, parts },
    rolled,
    counts: { treads: L.nT, balusters: L.nT * k, pickets, posts: 1 + wellPosts },
    weight,
    linearLb: linear.reduce((s, x) => s + x.lb, 0),
    plateLb: plate.reduce((s, x) => s + x.lb, 0),
  };
}
