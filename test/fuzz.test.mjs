// 1,000 random spirals across every option: nothing throws, money and geometry stay finite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, defaultRates } from '../js/state.js';
import { resolveSpiral } from '../js/spiral.js';
import { buildModel } from '../js/geometry.js';
import { estimate } from '../js/estimate.js';
import { codeCheck, codeBasis } from '../js/codecheck.js';
import { DIAMETERS, TREAD_ANGLES, SECTIONS } from '../js/data/rates.js';

let seed = 7; // fixed LCG so failures reproduce
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const keys = (use) => SECTIONS.filter((s) => s.use === use).map((s) => s.key);

test('1,000 random spirals stay finite and priced', () => {
  const R = defaultRates();
  for (let i = 0; i < 1000; i++) {
    const p = newProject();
    Object.assign(p.spiral, {
      ftf: 60 + rnd() * 180, dia: rnd() < 0.7 ? pick(DIAMETERS) : 40 + rnd() * 60,
      treadAngle: pick(TREAD_ANGLES)[0], targetRiser: 6 + rnd() * 4.5, turn: pick(['cw', 'ccw']),
      column: pick(keys('column')), mount: pick(['welded', 'hub']), tread: pick(keys('tread')),
      wellRail: rnd() < 0.7, railHeight: 30 + rnd() * 10, rail: pick(keys('rail')),
      picket: pick(keys('picket')), balusters: Math.floor(rnd() * 5), landingSize: rnd() < 0.3 ? 30 + rnd() * 20 : 0,
    });
    Object.assign(p.pricing, { method: pick(['fab', 'kit']), rolling: pick(['outside', 'inHouse']), finish: pick(Object.keys(R.finish)), install: rnd() < 0.8 });
    p.code = pick(['IRC', 'IBC', 'OSHA']);
    const L = resolveSpiral(p.spiral); const M = buildModel(L, p.spiral, codeBasis(p.code));
    const E = estimate(L, M, R, p.pricing, p.spiral); const C = codeCheck(L, M, p.code);
    const ctx = JSON.stringify({ i, sp: p.spiral, pr: p.pricing });
    for (const v of [L.riser, L.rail3.len, M.weight, E.fab.total, E.kit.total, E.perRiser]) assert.ok(Number.isFinite(v) && v > 0, ctx);
    assert.ok(L.riser <= p.spiral.targetRiser + 1e-9, ctx);
    assert.ok(C.length >= 8, ctx);
    for (const x of [...M.bom.linear, ...M.bom.plate]) assert.ok(Number.isFinite(x.lb) && x.lb > 0, ctx);
  }
});
