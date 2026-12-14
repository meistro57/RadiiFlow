// filename: js/data/rates.js
// Library defaults: steel sections, shop rates, rolling (outside roller vs in-house),
// spiral kit buy-out placeholders, and the code bases spiral stairs are screened against.
// Every price here is a PLACEHOLDER — real numbers live in the shop's private data,
// never in git (see private/README.md).

// ---------- sections ----------
// kind: pipe (od), bar (w = width / dia), flat, angle (lb/ft) and plate (lb per sq ft).
// Weights are the standard published values; rounded the way a takeoff would use them.
export const SECTIONS = [
  // spiral columns (Std pipe)
  { key: 'P3', label: '3" Std pipe (3 1/2" OD)', kind: 'pipe', od: 3.5, lbft: 7.58, use: 'column' },
  { key: 'P3_5', label: '3 1/2" Std pipe (4" OD)', kind: 'pipe', od: 4.0, lbft: 9.11, use: 'column' },
  { key: 'P4', label: '4" Std pipe (4 1/2" OD)', kind: 'pipe', od: 4.5, lbft: 10.79, use: 'column' },
  { key: 'P5', label: '5" Std pipe (5 9/16" OD)', kind: 'pipe', od: 5.563, lbft: 14.62, use: 'column' },
  { key: 'P6', label: '6" Std pipe (6 5/8" OD)', kind: 'pipe', od: 6.625, lbft: 18.97, use: 'column' },
  // rails (rolled helical rail and landing rail)
  { key: 'P1_25', label: '1 1/4" Std pipe (1 21/32" OD)', kind: 'pipe', od: 1.66, lbft: 2.27, use: 'rail' },
  { key: 'P1_5', label: '1 1/2" Std pipe (1 29/32" OD)', kind: 'pipe', od: 1.9, lbft: 2.72, use: 'rail' },
  { key: 'FB2x1_4', label: 'Flat bar 2" × 1/4" (cap rail)', kind: 'flat', w: 2, t: 0.25, lbft: 1.7, use: 'rail' },
  // balusters / pickets
  { key: 'SQ1_2', label: '1/2" square bar', kind: 'bar', w: 0.5, lbft: 0.85, use: 'picket' },
  { key: 'SQ5_8', label: '5/8" square bar', kind: 'bar', w: 0.625, lbft: 1.328, use: 'picket' },
  { key: 'SQ3_4', label: '3/4" square bar', kind: 'bar', w: 0.75, lbft: 1.913, use: 'picket' },
  { key: 'RD3_4', label: '3/4" round bar', kind: 'bar', w: 0.75, lbft: 1.502, use: 'picket' },
  // tread stiffeners, landing frame, posts
  { key: 'FB2_5x1_4', label: 'Flat bar 2 1/2" × 1/4"', kind: 'flat', w: 2.5, t: 0.25, lbft: 2.13, use: 'stiffener' },
  { key: 'FB3x3_8', label: 'Flat bar 3" × 3/8"', kind: 'flat', w: 3, t: 0.375, lbft: 3.83, use: 'stiffener' },
  { key: 'L2x2x1_4', label: 'Angle 2 × 2 × 1/4', kind: 'angle', w: 2, lbft: 3.19, use: 'frame' },
  { key: 'TS1_5x1_5x1_8', label: 'HSS 1 1/2 × 1 1/2 × 1/8 (post)', kind: 'tube', w: 1.5, lbft: 2.03, use: 'post' },
  // plate (lb per sq ft)
  { key: 'CK1_4', label: '1/4" checker plate', kind: 'plate', t: 0.25, lbsf: 11.3, use: 'tread' },
  { key: 'PL1_4', label: '1/4" plate', kind: 'plate', t: 0.25, lbsf: 10.21, use: 'tread' },
  { key: 'PL3_8', label: '3/8" plate', kind: 'plate', t: 0.375, lbsf: 15.32, use: 'tread' },
  { key: 'PL1_2', label: '1/2" plate', kind: 'plate', t: 0.5, lbsf: 20.42, use: 'base' },
];
export const section = (key) => SECTIONS.find((s) => s.key === key);

// ---------- rates (placeholders) ----------
export const RATES = {
  labor: { shop: 85, field: 95, drafting: 75 },              // $/hr
  material: { stock: 1.1, plate: 1.2, linearWaste: 0.1, plateWaste: 0.3 }, // $/lb, waste fractions
  parts: { anchor: 6, sleeveCap: 18 },                       // $ each
  // shop hours (fabricated stair)
  hours: {
    column: 1.5,          // cut, cap, base plate fit + weld
    perTread: 1.1,        // burn tread, fit + weld to column / hub, stiffener
    hubPerTread: 0.35,    // extra for a stacked hub sleeve instead of welding straight to the column
    perBaluster: 0.15,
    railPerFt: 0.08,      // fit + weld rolled rail to balusters
    railEnds: 1.0,        // returns / end caps
    landing: 4.0,
    landingRail: 2.0,
    wellRailPerFt: 0.35,
    draftingBase: 3.0, draftingPerTread: 0.1,
    installBase: 6, installPerTread: 0.5, crew: 2,           // field crew-hours = crew × (base + per tread)
  },
  // rolling — picked per member: outside roller or the shop's own bender
  rolling: {
    outside: { perFt: 14, perPiece: 45, minimum: 250, freight: 150 },
    inHouse: { setupHr: 1.5, hrPerFt: 0.12 },
    stockFt: 21,          // stick length; longer rails are spliced
  },
  finish: { // $/lb
    primer: { label: 'Shop primer', perLb: 0.12 },
    galv: { label: 'Hot-dip galvanize', perLb: 0.55, minimum: 250 },
    powder: { label: 'Powder coat', perLb: 0.9 },
    duplex: { label: 'Galvanize + powder (duplex)', perLb: 1.4, minimum: 250 },
  },
  delivery: 250,
  markup: { overhead: 0.12, profit: 0.15 },
  // kit buy-out (placeholders, by outside diameter in inches)
  kit: {
    base: { 48: 2400, 54: 2600, 60: 2800, 66: 3100, 72: 3400, 78: 3800, 84: 4200 },
    perTread: 95,          // price climbs with tread count (height)
    wellRailPerFt: 45,     // well rail is usually an add-on to the kit
    freight: 350,
    modsPct: 0.05,         // field mods / extras allowance on the kit price
    installBase: 5, installPerTread: 0.35,
  },
};

// ---------- code bases (screening, not engineering) ----------
// Walkline per IRC 2018+: 12" out from the narrow edge (the column face), radius ≤ 24 1/2".
export const CODE_BASES = {
  IRC: {
    label: 'IRC 2018+ (dwellings)', width: 26, riserMax: 9.5, headroom: 78,
    tread: { at: 'walkline', min: 6.75, walklineMaxR: 24.5 },
    rail: [34, 38], guardOpening: 4.375,
  },
  IBC: {
    label: 'IBC (spiral within a dwelling unit / non-egress)', width: 26, riserMax: 9.5, headroom: 78,
    tread: { at: '12in', min: 7.5 }, rail: [34, 38], guardOpening: 4,
  },
  OSHA: {
    label: 'OSHA 1910.25 (workplace)', width: 26, riserMax: 9.5, headroom: 78,
    tread: { at: '12in', min: 7.5 }, rail: [30, 38], guardOpening: 19,
  },
};

export const DIAMETERS = [48, 54, 60, 66, 72, 78, 84];
export const TREAD_ANGLES = [ // [degrees, label]
  [22.5, '22 1/2° — 16 per turn'],
  [360 / 14, '25.7° — 14 per turn'],
  [360 / 13, '27.7° — 13 per turn'],
  [30, '30° — 12 per turn'],
];
