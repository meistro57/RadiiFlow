// Spiral layout solver: risers, treads, rotation, rail and headroom geometry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject } from '../js/state.js';
import { resolveSpiral, overlap, depthAt, clearWidth, balusterGap } from '../js/spiral.js';

const base = (o = {}) => ({ ...newProject().spiral, ...o });
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

test('default 9\'-0" at a 9" target is 12 risers, 11 treads + the landing', () => {
  const L = resolveSpiral(base());
  assert.equal(L.n, 12); assert.equal(L.nT, 11); near(L.riser, 9);
  assert.equal(L.treads.length, 11); near(L.treads.at(-1).z, 99);
  near(L.landing.z, 108); near(L.rotation, 330);
});

test('risers never exceed the target and always sum to floor-to-floor', () => {
  for (const ftf of [96, 100.5, 108, 117.25, 126, 150, 200]) for (const t of [7.5, 8.25, 9, 9.5]) {
    const L = resolveSpiral(base({ ftf, targetRiser: t }));
    assert.ok(L.riser <= t + 1e-9, `${ftf}/${t} → ${L.riser}`);
    near(L.riser * L.n, ftf, 1e-9);
    assert.ok(L.ftf / (L.n - 1) > t, 'uses the fewest risers that fit');
  }
});

test('treads sweep one tread angle each, end to end', () => {
  const L = resolveSpiral(base({ treadAngle: 22.5 }));
  L.treads.forEach((t, i) => { near(t.a0, i * 22.5); near(t.a1 - t.a0, 22.5); });
  near(L.landing.a0, L.nT * 22.5);
});

test('helical rail length is the helix: sweep around the rail radius against the rise', () => {
  const L = resolveSpiral(base());
  const arc = L.rail3.Rr * (330 * Math.PI / 180);
  near(L.rail3.len, Math.hypot(arc, 99), 1e-9);
});

test('tread depth and clear width at the 5\'-0" default', () => {
  const L = resolveSpiral(base());
  near(depthAt(L, L.rn + 12), 14.25 * Math.PI / 6, 1e-9); // 7 7/16"
  assert.ok(clearWidth(L) > 26 && clearWidth(L) < 26.1);
});

test('stacked hubs move the narrow edge out to the hub face', () => {
  const W = resolveSpiral(base()), H = resolveSpiral(base({ mount: 'hub' }));
  assert.equal(H.hub.key, 'P5'); assert.ok(H.rn > W.rn);
  assert.ok(depthAt(H, H.rn + 12) > depthAt(W, W.rn + 12));
  assert.ok(clearWidth(H) < clearWidth(W));
});

test('headroom: a full turn passes over itself, under-landing is checked too', () => {
  const tall = resolveSpiral(base({ ftf: 150 })); // 17 risers, more than a turn
  assert.equal(tall.headroom.kAbove, 12);
  near(tall.headroom.tread, 12 * tall.riser - (0.25 + 2.5));
  assert.ok(isFinite(tall.headroom.landing));
  assert.ok(tall.headroom.min <= tall.headroom.tread);
});

test('overlap() works across the 360° seam', () => {
  assert.ok(overlap(350, 370, 0, 30)); assert.ok(overlap(0, 30, 345, 375));
  assert.ok(!overlap(0, 30, 30, 60)); assert.ok(!overlap(0, 30, 90, 180));
});

test('more balusters per tread → smaller opening', () => {
  const L = resolveSpiral(base());
  assert.ok(balusterGap(L, 4) < balusterGap(L, 3));
});

test('cw and ccw only flip direction', () => {
  const a = resolveSpiral(base({ turn: 'ccw' })), b = resolveSpiral(base({ turn: 'cw' }));
  assert.equal(a.dir, 1); assert.equal(b.dir, -1); near(a.rail3.len, b.rail3.len);
});
