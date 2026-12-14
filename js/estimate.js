// filename: js/estimate.js
// Model + rates → priced estimate. Pure: no DOM.
//
// Two ways to supply a spiral stair, always both priced so the estimator can compare:
//   fab — fabricate in the shop from the BOM (material, shop labor, rolling, finish)
//   kit — buy out a manufacturer kit (placeholder price table) plus freight and mods
// Both add field install, delivery and markup the same way. `primary` is the one
// the bid uses (pricing.method).

const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

function markup(cost, R) { return cost * (1 + R.markup.overhead) * (1 + R.markup.profit) - cost; }

function finishCost(lb, key, R) {
  const f = R.finish[key] || R.finish.primer;
  return { label: f.label, cost: Math.max(f.minimum || 0, lb * f.perLb) };
}

/** Rolling the helical rail (and any other rolled member): outside roller or in-house bender. */
export function rollingCost(rolled, how, R) {
  const ro = R.rolling;
  const ft = sum(rolled, (m) => m.len / 12);
  const pieces = sum(rolled, (m) => m.pieces);
  if (how === 'inHouse') {
    const hrs = pieces * ro.inHouse.setupHr + ft * ro.inHouse.hrPerFt;
    return { how, label: 'Rolled in-house', hours: hrs, cost: hrs * R.labor.shop, ft, pieces };
  }
  const cost = Math.max(ro.outside.minimum, ft * ro.outside.perFt + pieces * ro.outside.perPiece) + ro.outside.freight;
  return { how: 'outside', label: 'Sent out to roller', hours: 0, cost, ft, pieces };
}

function install(L, R, pricing, kit = false) {
  if (!pricing.install) return { hours: 0, cost: 0 };
  const h = kit ? R.kit : R.hours;
  const hours = R.hours.crew * (h.installBase + h.installPerTread * L.nT);
  return { hours, cost: hours * R.labor.field };
}

export function estimateFab(L, M, R, pricing, sp) {
  const H = R.hours;
  const material = M.linearLb * (1 + R.material.linearWaste) * R.material.stock
    + M.plateLb * (1 + R.material.plateWaste) * R.material.plate;
  const parts = sum(M.bom.parts, (p) => (R.parts[p.role] || 0) * p.qty);
  const shopHrs = H.column + L.nT * (H.perTread + (sp.mount === 'hub' ? H.hubPerTread : 0))
    + M.counts.balusters * H.perBaluster + (L.rail3.len / 12) * H.railPerFt + H.railEnds
    + H.landing + H.landingRail + (M.wellLen / 12) * H.wellRailPerFt;
  const draftHrs = H.draftingBase + H.draftingPerTread * L.nT;
  const roll = rollingCost(M.rolled, pricing.rolling, R);
  const fin = finishCost(M.weight, pricing.finish, R);
  const inst = install(L, R, pricing);
  const lines = [
    { group: 'Material', label: 'Stock steel', note: `${Math.round(M.linearLb)} lb + ${Math.round(R.material.linearWaste * 100)}% waste`, cost: M.linearLb * (1 + R.material.linearWaste) * R.material.stock },
    { group: 'Material', label: 'Plate (treads, landing, base)', note: `${Math.round(M.plateLb)} lb + ${Math.round(R.material.plateWaste * 100)}% drop`, cost: M.plateLb * (1 + R.material.plateWaste) * R.material.plate },
    { group: 'Material', label: 'Purchased parts', note: 'anchors, column cap', cost: parts },
    { group: 'Labor', label: 'Shop fabrication', note: `${shopHrs.toFixed(1)} hr @ $${R.labor.shop}`, cost: shopHrs * R.labor.shop, hours: shopHrs },
    { group: 'Labor', label: 'Shop drawings', note: `${draftHrs.toFixed(1)} hr @ $${R.labor.drafting}`, cost: draftHrs * R.labor.drafting, hours: draftHrs },
    { group: 'Rolling', label: roll.label, note: `${roll.ft.toFixed(1)} ft, ${roll.pieces} pc${roll.how === 'inHouse' ? ` · ${roll.hours.toFixed(1)} hr` : ''}`, cost: roll.cost, hours: roll.hours },
    { group: 'Finish', label: fin.label, note: `${Math.round(M.weight)} lb`, cost: fin.cost },
  ];
  if (inst.cost) lines.push({ group: 'Field', label: 'Install', note: `${inst.hours.toFixed(1)} crew-hr @ $${R.labor.field}`, cost: inst.cost, hours: inst.hours });
  lines.push({ group: 'Other', label: 'Delivery', note: '', cost: R.delivery });
  return wrap('fab', lines, R, { material, shopHrs, draftHrs, roll });
}

/** Kit price: placeholder table by diameter (nearest size up) + per tread + landing rail. */
export function kitPrice(L, M, R) {
  const sizes = Object.keys(R.kit.base).map(Number).sort((a, b) => a - b);
  const size = sizes.find((d) => d >= L.D - 0.01) ?? sizes[sizes.length - 1];
  const price = R.kit.base[size] + R.kit.perTread * L.nT + R.kit.wellRailPerFt * (M.wellLen / 12);
  return { size, price, oversize: L.D > sizes[sizes.length - 1] + 0.01 };
}

export function estimateKit(L, M, R, pricing) {
  const kp = kitPrice(L, M, R);
  const inst = install(L, R, pricing, true);
  const lines = [
    { group: 'Kit', label: `Spiral kit, ${kp.size / 12}' dia`, note: `${L.nT} treads, landing + landing rail${M.well ? ', well rail' : ''}`, cost: kp.price },
    { group: 'Kit', label: 'Kit freight', note: '', cost: R.kit.freight },
    { group: 'Kit', label: 'Field mods allowance', note: `${Math.round(R.kit.modsPct * 100)}% of kit`, cost: kp.price * R.kit.modsPct },
  ];
  if (inst.cost) lines.push({ group: 'Field', label: 'Install', note: `${inst.hours.toFixed(1)} crew-hr @ $${R.labor.field}`, cost: inst.cost, hours: inst.hours });
  return wrap('kit', lines, R, { kit: kp });
}

function wrap(kind, lines, R, extra) {
  const cost = sum(lines, (l) => l.cost);
  const mk = markup(cost, R);
  const hours = sum(lines, (l) => l.hours || 0);
  return { kind, lines, cost, markup: mk, total: cost + mk, hours, ...extra };
}

export function estimate(L, M, R, pricing, sp) {
  const fab = estimateFab(L, M, R, pricing, sp);
  const kit = estimateKit(L, M, R, pricing);
  const primary = pricing.method === 'kit' ? kit : fab;
  return { fab, kit, primary, perRiser: primary.total / L.n, weight: M.weight };
}
