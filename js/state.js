// filename: js/state.js
// Project defaults, normalization of saved bids, and the undo/redo store.
// Everything internal is inches and degrees. Money is never stored in the bid:
// it is recomputed from the project + rates every time.

import { getPath, setPath, deepClone, uid, todayISO } from './util.js';
import { RATES } from './data/rates.js';

export function defaultSpiral() {
  return {
    ftf: 108,            // finished floor to finished floor (9'-0")
    dia: 60,             // outside diameter (5'-0")
    treadAngle: 30,      // degrees per tread (12 per turn)
    targetRiser: 9,      // the solver keeps every riser at or under this
    turn: 'ccw',         // walking up: 'ccw' = counter-clockwise (seen from above), 'cw' = clockwise
    column: 'P4',
    mount: 'welded',     // 'welded' treads straight to the column | 'hub' stacked hub sleeves (kit style)
    tread: 'CK1_4',
    stiffener: 'FB2_5x1_4',
    landingSize: 0,      // 0 = auto (outside radius + 1"); else side of the square platform
    wellRail: true,      // guard around the rest of the floor opening on the upper floor
    railHeight: 36,      // above the tread nosing
    rail: 'P1_5',
    picket: 'SQ3_4',
    balusters: 0,        // per tread; 0 = auto (fewest that pass the guard opening)
  };
}

export function defaultPricing() {
  return {
    method: 'fab',       // 'fab' fabricate in the shop | 'kit' buy out a kit
    rolling: 'outside',  // helical rail: 'outside' roller | 'inHouse' bender
    finish: 'primer',
    install: true,
  };
}

export function newProject() {
  return {
    id: uid('bid'), app: 'radiiflow', fileVersion: 1,
    meta: { name: 'New spiral stair bid', client: '', site: '', date: todayISO(), notes: '' },
    code: 'IRC',
    spiral: defaultSpiral(),
    pricing: defaultPricing(),
    updatedAt: Date.now(),
  };
}

/** Deep-merge a saved / imported bid onto today's defaults, so old bids keep loading. */
export function normalizeProject(p) {
  const d = newProject();
  if (!p || typeof p !== 'object') return d;
  const fill = (a, b) => {
    for (const k of Object.keys(a)) {
      if (b[k] === undefined || b[k] === null) b[k] = deepClone(a[k]);
      else if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) && typeof b[k] === 'object') fill(a[k], b[k]);
    }
  };
  const out = deepClone(p);
  fill(d, out);
  out.id ||= d.id;
  return out;
}

export const defaultRates = () => deepClone(RATES);

export function createStore(project) {
  const listeners = new Set();
  const undo = [], redo = [];
  let lastPush = 0;
  const store = {
    project,
    get(path) { return getPath(store.project, path); },
    /** set a project value; coalesces rapid edits (typing, sliders) into one undo step */
    set(path, value, { coalesce = true } = {}) {
      const now = Date.now();
      if (!coalesce || now - lastPush > 600) { undo.push(JSON.stringify(store.project)); if (undo.length > 120) undo.shift(); redo.length = 0; }
      lastPush = now;
      setPath(store.project, path, value);
      store.project.updatedAt = now;
      store.emit('project');
    },
    mutate(fn) {
      undo.push(JSON.stringify(store.project)); if (undo.length > 120) undo.shift(); redo.length = 0; lastPush = 0;
      fn(store.project); store.project.updatedAt = Date.now();
      store.emit('project');
    },
    replace(p) { undo.length = 0; redo.length = 0; store.project = p; store.emit('load'); },
    canUndo: () => undo.length > 0, canRedo: () => redo.length > 0,
    undo() { if (!undo.length) return; redo.push(JSON.stringify(store.project)); store.project = JSON.parse(undo.pop()); lastPush = 0; store.emit('history'); },
    redo() { if (!redo.length) return; undo.push(JSON.stringify(store.project)); store.project = JSON.parse(redo.pop()); lastPush = 0; store.emit('history'); },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit(what) { for (const fn of listeners) fn(what); },
  };
  return store;
}
