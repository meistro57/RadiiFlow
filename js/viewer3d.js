// filename: js/viewer3d.js
// Three.js view of the spiral: column, pie treads, balusters, the rolled helical
// rail, the top landing with its guard, the upper floor with its opening, and
// dimension labels. Rebuilt from the layout on every change (a spiral is small).

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/CSS2DRenderer.js';
import { ftIn, inch } from './util.js';

const RAD = Math.PI / 180;
// plan: x, y with z up  →  world: x, y-up, z = -y (so ccw seen from above stays ccw)
const W = (x, y, z) => new THREE.Vector3(x, z, -y);

export class Viewer3D {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(r.domElement);
    this.labels = new CSS2DRenderer();
    Object.assign(this.labels.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
    el.appendChild(this.labels.domElement);

    const s = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 2, 20000);
    const pm = new THREE.PMREMGenerator(r);
    s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.55;
    s.add(new THREE.HemisphereLight(0xffffff, 0x8d8a84, 1.1));
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
    const sc = sun.shadow.camera; sc.left = sc.bottom = -200; sc.right = sc.top = 200; sc.far = 2000;
    s.add(sun, sun.target);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1200, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 1 }));
    ground.position.y = -0.6; ground.receiveShadow = true; s.add(ground);
    const grid = new THREE.GridHelper(720, 60, 0xc4c9ce, 0xd3d7db); grid.position.y = -0.55; grid.material.transparent = true; grid.material.opacity = 0.55; s.add(grid);

    this.mats = {
      steel: new THREE.MeshStandardMaterial({ color: 0x2b2f34, metalness: 0.45, roughness: 0.5 }),
      tread: new THREE.MeshStandardMaterial({ color: 0x5a6068, metalness: 0.5, roughness: 0.45 }),
      rail: new THREE.MeshStandardMaterial({ color: 0xe0592a, metalness: 0.3, roughness: 0.45 }),
      slab: new THREE.MeshStandardMaterial({ color: 0xbcb8b0, roughness: 0.95, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
    };
    this.group = new THREE.Group(); s.add(this.group);
    this.showSite = true; this.showDims = true;

    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.12;
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const loop = () => { this.controls.update(); r.render(s, this.camera); this.labels.render(s, this.camera); this._raf = requestAnimationFrame(loop); };
    loop();
  }

  resize() {
    const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
    this.renderer.setSize(w, h, false); this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    this.labels.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  setTheme(dark) { this.scene.background = new THREE.Color(dark ? 0x15181c : 0xeef1f3); }

  clear() {
    for (const o of [...this.group.children]) {
      this.group.remove(o);
      o.traverse?.((c) => { c.geometry?.dispose?.(); if (c.element) c.element.remove(); });
    }
  }

  add(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; this.group.add(m); return m; }

  /** A straight round or square bar between two world points. */
  bar(a, b, d, mat, square = false) {
    const len = a.distanceTo(b); if (len < 1e-3) return;
    const g = square ? new THREE.BoxGeometry(d, len, d) : new THREE.CylinderGeometry(d / 2, d / 2, len, 12);
    const m = this.add(g, mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  }

  label(text, pos, cls = '') {
    const div = document.createElement('div'); div.className = `dim3 ${cls}`; div.textContent = text;
    const o = new CSS2DObject(div); o.position.copy(pos); this.group.add(o);
  }

  update(L, M) {
    this.clear();
    const d = L.dir; // +1 ccw, −1 cw (seen from above)
    const ang = (deg) => d * deg * RAD;
    const P = (r, deg, z) => W(r * Math.cos(ang(deg)), r * Math.sin(ang(deg)), z);

    // column + base plate
    this.bar(W(0, 0, 0), W(0, 0, L.ftf + L.railHeight), L.col.od, this.mats.steel);
    const bp = this.add(new THREE.BoxGeometry(12, 0.5, 12), this.mats.steel); bp.position.set(0, 0.25, 0);

    // treads: pie plates (extruded sector), stiffener under the nosing, hub if stacked
    const t = L.tread.t;
    for (const tr of L.treads) {
      const shape = new THREE.Shape();
      const a0 = ang(tr.a0), a1 = ang(tr.a1);
      shape.absarc(0, 0, L.R, Math.min(a0, a1), Math.max(a0, a1), false);
      shape.absarc(0, 0, L.rn, Math.max(a0, a1), Math.min(a0, a1), true);
      const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 18 });
      g.rotateX(-Math.PI / 2); // shape x,y (plan) → world x, -z ; extrude goes up
      const m = this.add(g, this.mats.tread); m.position.y = tr.z - t;
      this.bar(P(L.rn, tr.a0 + 1.2, tr.z - t - L.stiff.w / 2), P(L.R - 0.5, tr.a0 + 1.2, tr.z - t - L.stiff.w / 2), L.stiff.w, this.mats.steel, true);
      if (L.hub) this.bar(W(0, 0, tr.z - L.riser + 0.1), W(0, 0, tr.z - 0.05), L.hub.od, this.mats.steel);
      // balusters
      for (let j = 0; j < M.k; j++) {
        const a = tr.a0 + (j + 0.5) * (L.theta / M.k);
        const zr = L.rail3.z0 + (a / L.theta) * L.riser; // follows the rail
        this.bar(P(L.rail3.Rr, a, tr.z), P(L.rail3.Rr, a, zr), M.picket.w, this.mats.steel, M.picket.key.startsWith('SQ'));
      }
    }

    // helical rail (rolled)
    const pts = []; const N = Math.max(24, Math.round(L.rail3.sweep / 4));
    for (let i = 0; i <= N; i++) { const a = (i / N) * L.rail3.sweep; pts.push(P(L.rail3.Rr, a, L.rail3.z0 + (a / Math.max(L.rail3.sweep, 1e-6)) * L.rail3.rise)); }
    if (pts.length > 1 && L.rail3.sweep > 0) this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, (L.rail.od || 1.9) / 2, 10, false), this.mats.rail);

    // top landing: square platform, column at one corner, spanning the landing sweep
    const s = L.landing.side, la = L.landing.a0;
    const u = (deg) => [Math.cos(ang(deg)), Math.sin(ang(deg))];
    const [ux, uy] = u(la), [vx, vy] = u(la + 90);
    const corner = (p, q) => W(p * ux * s + q * vx * s, p * uy * s + q * vy * s, 0);
    const sq = new THREE.Shape([[0, 0], [1, 0], [1, 1], [0, 1]].map(([p, q]) => { const v = corner(p, q); return new THREE.Vector2(v.x, -v.z); }));
    const lg = new THREE.ExtrudeGeometry(sq, { depth: L.landing.depth, bevelEnabled: false }); lg.rotateX(-Math.PI / 2);
    const lm = this.add(lg, this.mats.tread); lm.position.y = L.ftf - L.landing.depth;
    // guard posts + top rail + pickets along a polyline at the landing / floor level
    const guard = (pts, z) => {
      const top = (v) => v.clone().setY(z + L.railHeight);
      for (let i = 0; i < pts.length; i++) this.bar(pts[i], top(pts[i]), 1.5, this.mats.steel, true);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        this.bar(top(a), top(b), L.rail.od || 1.9, this.mats.rail);
        const n = Math.max(1, Math.round(a.distanceTo(b) / 4.75));
        for (let j = 1; j < n; j++) { const c = a.clone().lerp(b, j / n); this.bar(c, top(c).setY(z + L.railHeight - 1), M.picket.w, this.mats.steel, true); }
      }
    };
    const at = (p, q) => corner(p, q).setY(L.ftf);
    // landing rail: the radial edge at the end of the sweep, looking down into the well
    guard([at(0, L.rc / s), at(0, 1)], L.ftf); // from the column face out to the corner
    // site: upper floor with the square opening, squared to the landing (which fills one corner)
    const h = L.opening / 2; // = landing side
    if (this.showSite) {
      const ext = h + 60;
      const toV2 = ([p, q]) => { const v = corner(p / s, q / s); return new THREE.Vector2(v.x, -v.z); };
      const slab = new THREE.Shape([[-ext, -ext], [ext, -ext], [ext, ext], [-ext, ext]].map(toV2));
      slab.holes.push(new THREE.Path([[-h, -h], [-h, h], [h, h], [h, -h]].map(toV2)));
      const g = new THREE.ExtrudeGeometry(slab, { depth: 6, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      const m = this.add(g, this.mats.slab, false); m.position.y = L.ftf - 6; m.renderOrder = 2;
    }
    // well rail: around the opening on the upper floor, except the landing's two outer edges
    if (M.well) guard([at(1, 0), at(1, -1), at(-1, -1), at(-1, 1), at(0, 1)], L.ftf);

    if (this.showDims) {
      this.label(`${ftIn(L.ftf)} floor to floor`, W(L.R + 14, 0, L.ftf / 2));
      this.label(`${ftIn(L.D)} dia`, P(L.R + 6, 180, 2));
      this.label(`${L.n}R @ ${inch(L.riser)}`, P(L.R * 0.6, L.treads[0]?.a0 ?? 0, (L.treads[0]?.z ?? L.riser) + 3), 'accent');
      this.label(`${L.rotation}° to landing`, P(L.R * 0.6, L.landing.a0 + 45, L.ftf + 3));
    }
    this.target = new THREE.Vector3(0, L.ftf / 2, 0);
    this.size = Math.max(L.ftf, L.D);
    this.sun.position.set(L.R * 3, L.ftf * 2.4, L.R * 2.2); this.sun.target.position.set(0, 0, 0);
    if (!this._framed) { this.view('iso'); this._framed = true; }
  }

  view(kind) {
    const t = this.target || new THREE.Vector3(0, 50, 0), s = (this.size || 120) * 2.5;
    const pos = { iso: [s * 0.8, t.y + s * 0.45, s * 0.9], front: [0, t.y, s * 1.3], side: [s * 1.3, t.y, 0], top: [0.01, s * 1.6, 0] }[kind] || [s, s, s];
    this.camera.position.set(...pos); this.controls.target.copy(t); this.controls.update();
  }

  snapshot() { return this.renderer.domElement.toDataURL('image/png'); }
}
