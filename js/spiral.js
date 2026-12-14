// filename: js/spiral.js
// Spiral stair layout solver. Pure: no DOM, so Node tests import it directly.
//
// Conventions: inches and degrees. The column is at the origin, z is up.
// Tread i (1..nT) has its top at z = i × riser and sweeps from angle (i−1)θ to iθ
// in the walking direction; its nosing (leading edge) is at (i−1)θ. The top
// landing is the last riser: it starts at nT × θ and sweeps LANDING_SWEEP. It is a
// square platform in one corner of the square floor opening (the opening is squared
// to it), so the platform's outer edges sit on the floor framing. Its radial edge at
// the end of the sweep looks down into the well and needs a landing rail.

import { section, SECTIONS } from './data/rates.js';

export const LANDING_SWEEP = 90;
export const BALUSTER_INSET = 0.75; // baluster centerline in from the tread's outer edge
const EPS = 1e-9;

const r2 = (v) => Math.round(v * 1e6) / 1e6;

export function resolveSpiral(sp) {
  const col = section(sp.column) || section('P4');
  const tread = section(sp.tread) || section('CK1_4');
  const stiff = section(sp.stiffener) || section('FB2_5x1_4');
  const rail = section(sp.rail) || section('P1_5');

  const ftf = Math.max(24, +sp.ftf || 0);
  const R = Math.max(18, (+sp.dia || 60) / 2);
  const rc = col.od / 2;
  const hub = sp.mount === 'hub' ? hubSection(col) : null;
  const rn = hub ? hub.od / 2 : rc; // narrow edge of the treads: hub face or column face
  const theta = Math.min(45, Math.max(15, +sp.treadAngle || 30));
  const target = Math.min(12, Math.max(5, +sp.targetRiser || 9));

  const n = Math.max(2, Math.ceil(ftf / target - EPS)); // risers, top landing included
  const riser = ftf / n;
  const nT = n - 1;                                     // treads below the landing
  const dir = sp.turn === 'cw' ? -1 : 1;
  const stepsPerTurn = 360 / theta;

  const treads = [];
  for (let i = 1; i <= nT; i++) treads.push({ i, z: r2(i * riser), a0: r2((i - 1) * theta), a1: r2(i * theta) });

  const landingSide = Math.max(R + 1, +sp.landingSize > 0 ? +sp.landingSize : R + 1);
  const landing = { a0: r2(nT * theta), a1: r2(nT * theta + LANDING_SWEEP), z: ftf, side: landingSide, depth: tread.t + 2 };

  const Rr = R - BALUSTER_INSET; // rail centerline radius
  const railSweep = nT * theta;
  const railRise = nT * riser;
  const railLen = Math.hypot(Rr * railSweep * Math.PI / 180, railRise);

  // tread-over-tread: the tread directly above a nosing is k treads up, k = first kθ ≥ 360
  const kAbove = Math.ceil(stepsPerTurn - EPS);
  const treadDepth = tread.t + stiff.w;
  const headTread = kAbove <= nT ? kAbove * riser - treadDepth : Infinity;
  // under the top landing: highest tread whose sweep overlaps the landing's (mod 360)
  let headLanding = Infinity;
  for (const t of treads) {
    if (overlap(t.a0, t.a1, landing.a0, landing.a1)) headLanding = Math.min(headLanding, ftf - landing.depth - t.z);
  }

  return {
    ftf, R, D: 2 * R, rc, rn, hub, col, tread, stiff, rail, theta, target, n, nT, riser, dir, stepsPerTurn,
    treads, landing,
    rotation: r2(nT * theta),
    rail3: { Rr, sweep: railSweep, rise: railRise, len: railLen, z0: riser + (+sp.railHeight || 36) },
    railHeight: +sp.railHeight || 36,
    headroom: { tread: headTread, landing: headLanding, min: Math.min(headTread, headLanding), kAbove },
    // square floor opening, centered on the column and squared to the landing, which fills one corner
    opening: 2 * landingSide,
  };
}

/** Do two angular sweeps (degrees, a0 < a1) overlap by more than a sliver, modulo 360? */
export function overlap(a0, a1, b0, b1) {
  for (const k of [-2, -1, 0, 1, 2]) {
    const s = Math.max(a0, b0 + 360 * k), e = Math.min(a1, b1 + 360 * k);
    if (e - s > 0.5) return true;
  }
  return false;
}

/** The pipe that slips over the column for a stacked hub (next size whose ID clears the OD). */
export function hubSection(col) {
  const pipes = SECTIONS.filter((s) => s.kind === 'pipe' && s.use === 'column').sort((a, b) => a.od - b.od);
  return pipes.find((s) => s.od - 0.5 > col.od + 0.06) || { key: 'HUB', label: `Hub sleeve for ${col.label}`, kind: 'pipe', od: col.od + 1, lbft: col.lbft * 1.3 };
}

/** Tread depth (arc between nosings) at radius r from the column center. */
export const depthAt = (L, r) => r * L.theta * Math.PI / 180;

/** Clear walking width: narrow edge (column or hub face) to the inside face of the rail. */
export const clearWidth = (L) => (L.rail3.Rr - (L.rail.od || L.rail.w || 1.5) / 2) - L.rn;

/** Baluster clear opening along the outer edge for k balusters per tread. */
export const balusterGap = (L, k, picket) => (L.rail3.Rr * L.theta * Math.PI / 180) / k - (picket?.w || 0.75);
