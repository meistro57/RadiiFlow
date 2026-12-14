// BOM, rolling and pricing: fabricate vs kit, outside vs in-house rolling.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, defaultRates, normalizeProject } from '../js/state.js';
import { resolveSpiral } from '../js/spiral.js';
import { buildModel, autoBalusters } from '../js/geometry.js';
import { estimate, rollingCost, kitPrice } from '../js/estimate.js';
import { codeBasis } from '../js/codecheck.js';

function run(o = {}, pr = {}, code = 'IRC') {
  const p = newProject(); Object.assign(p.spiral, o); Object.assign(p.pricing, pr); p.code = code;
  const L = resolveSpiral(p.spiral); const M = buildModel(L, p.spiral, codeBasis(code));
  return { p, L, M, E: estimate(L, M, defaultRates(), p.pricing, p.spiral) };
}

test('default bid lands in a sane band (placeholder rates)', () => {
  const { E, M } = run();
  assert.ok(E.fab.total > 5000 && E.fab.total < 14000, `fab ${E.fab.total}`);
  assert.ok(E.kit.total > 5000 && E.kit.total < 14000, `kit ${E.kit.total}`);
  assert.ok(M.weight > 500 && M.weight < 1200, `weight ${M.weight}`);
});

test('BOM: one column, a tread plate per tread, balusters per tread', () => {
  const { L, M } = run();
  const col = M.bom.linear.find((x) => x.what === 'Center column');
  assert.equal(col.len, 108 + 36);
  assert.equal(M.bom.plate.find((x) => x.what === 'Treads').qty, L.nT);
  assert.equal(M.counts.balusters, L.nT * M.k);
});

test('auto balusters: fewest per tread that meet the guard opening', () => {
  const { L, M } = run();
  assert.equal(M.k, autoBalusters(L, M.picket, 4.375));
  assert.equal(run({}, {}, 'IBC').M.k >= M.k, true); // 4" is tighter than 4 3/8"
  assert.equal(run({ balusters: 2 }).M.k, 2);
});

test('helical rail is the rolled member; pieces split at 21\' stock', () => {
  const short = run().M.rolled[0], tall = run({ ftf: 240, dia: 84 }).M.rolled[0];
  assert.equal(short.pieces, 1);
  assert.ok(tall.pieces >= 2, `${tall.len}`);
});

test('rolling: outside has a minimum + freight; in-house is shop hours', () => {
  const R = defaultRates();
  const rolled = [{ len: 12, pieces: 1 }];
  const out = rollingCost(rolled, 'outside', R);
  assert.equal(out.cost, R.rolling.outside.minimum + R.rolling.outside.freight);
  const inh = rollingCost(rolled, 'inHouse', R);
  assert.equal(inh.hours, R.rolling.inHouse.setupHr + R.rolling.inHouse.hrPerFt);
  assert.equal(inh.cost, inh.hours * R.labor.shop);
});

test('switching rolling or method changes the right total only', () => {
  const a = run(), b = run({}, { rolling: 'inHouse' }), c = run({}, { method: 'kit' });
  assert.notEqual(a.E.fab.total, b.E.fab.total);
  assert.equal(a.E.kit.total, b.E.kit.total);
  assert.equal(c.E.primary.kind, 'kit'); assert.equal(a.E.primary.kind, 'fab');
});

test('kit price picks the next size up and flags oversize', () => {
  const R = defaultRates();
  const { L, M } = run({ dia: 63 });
  assert.equal(kitPrice(L, M, R).size, 66);
  const big = run({ dia: 96 });
  assert.equal(kitPrice(big.L, big.M, R).oversize, true);
});

test('install off removes field lines from both', () => {
  const { E } = run({}, { install: false });
  assert.ok(!E.fab.lines.some((l) => l.group === 'Field'));
  assert.ok(!E.kit.lines.some((l) => l.group === 'Field'));
});

test('markup is overhead then profit on cost', () => {
  const { E } = run(); const R = defaultRates();
  assert.ok(Math.abs(E.fab.total - E.fab.cost * (1 + R.markup.overhead) * (1 + R.markup.profit)) < 1e-6);
});

test('old or partial bids load onto today\'s defaults', () => {
  const p = normalizeProject({ id: 'bid_x', meta: { name: 'Old' }, spiral: { dia: 66 } });
  assert.equal(p.id, 'bid_x'); assert.equal(p.meta.name, 'Old'); assert.equal(p.spiral.dia, 66);
  assert.equal(p.spiral.treadAngle, 30); assert.equal(p.pricing.rolling, 'outside');
});

test('floor opening is squared to the landing, which fills one corner', () => {
  const { L, M } = run();
  assert.equal(L.landing.side, 31); assert.equal(L.opening, 62); // 5'-0" stair → 5'-2" opening
  assert.equal(M.wellLen, 4 * 62 - 2 * 31);                       // well rail: perimeter less the landing's outer edges
  assert.equal(M.landRail, 31 - L.rc);
  const big = run({ landingSize: 40 });
  assert.equal(big.L.opening, 80);
});

test('well rail off drops its rail, posts and pickets', () => {
  const on = run(), off = run({ wellRail: false });
  assert.equal(off.M.wellLen, 0);
  assert.ok(!off.M.bom.linear.some((x) => x.what.startsWith('Well rail')));
  assert.ok(off.E.fab.total < on.E.fab.total && off.E.kit.total < on.E.kit.total);
  assert.ok(off.M.bom.linear.some((x) => x.what === 'Landing rail')); // the landing rail always stays
});
