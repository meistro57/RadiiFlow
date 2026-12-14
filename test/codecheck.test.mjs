// Code screening for spiral stairs (IRC 2018+, IBC, OSHA).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject } from '../js/state.js';
import { resolveSpiral } from '../js/spiral.js';
import { buildModel } from '../js/geometry.js';
import { codeCheck, codeBasis, worst } from '../js/codecheck.js';

function check(o = {}, code = 'IRC') {
  const sp = { ...newProject().spiral, ...o };
  const L = resolveSpiral(sp); const M = buildModel(L, sp, codeBasis(code));
  const C = codeCheck(L, M, code);
  return { C, get: (t) => C.find((c) => c.title.startsWith(t)) };
}

test('the default 5\'-0" IRC spiral passes', () => {
  const { C } = check();
  assert.equal(worst(C), 'pass', C.filter((c) => c.level !== 'pass').map((c) => c.title).join(', '));
});

test('a 4\'-0" spiral fails the 26" clear width', () => assert.equal(check({ dia: 48 }).get('Clear width').level, 'fail'));

test('riser over 9 1/2" fails', () => assert.equal(check({ targetRiser: 10 }).get('Riser height').level, 'fail'));

test('IBC/OSHA measure tread depth 12" from the narrow edge (7 1/2" min)', () => {
  assert.equal(check({}, 'IBC').get('Tread depth 12"').level, 'fail');            // 7 7/16" on a 4" column
  assert.equal(check({ column: 'P5' }, 'IBC').get('Tread depth 12"').level, 'pass'); // bigger column
  assert.equal(check({ mount: 'hub', dia: 66 }, 'OSHA').get('Tread depth 12"').level, 'pass');
});

test('IRC checks the walkline radius and depth at the walkline', () => {
  const { get } = check();
  assert.equal(get('Walkline radius').level, 'pass');
  assert.equal(get('Tread depth at walkline').level, 'pass');
});

test('handrail height outside 34–38" fails', () => {
  assert.equal(check({ railHeight: 32 }).get('Handrail height').level, 'fail');
  assert.equal(check({ railHeight: 32 }, 'OSHA').get('Handrail height').level, 'pass'); // OSHA allows 30"
});

test('too few balusters fails the guard opening', () => assert.equal(check({ balusters: 1 }).get('Baluster opening').level, 'fail'));

test('a tall stair with big risers and many treads per turn can fail headroom', () => {
  const { get } = check({ ftf: 160, treadAngle: 30, targetRiser: 6 });
  assert.equal(get('Headroom').level, 'fail');
});

test('the scope note is always there and never turns the chip yellow on its own', () => {
  const { C } = check();
  assert.ok(C.some((c) => c.group === 'Scope'));
  assert.equal(worst(C), 'pass');
});
