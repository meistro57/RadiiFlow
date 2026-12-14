// filename: js/main.js
// Boot + the recompute loop:
//   store.project → resolveSpiral() → buildModel() → estimate() → codeCheck()
//   → Viewer3D.update(), panel, summary, top bar.
// The results are exposed as window.radiiflow for console debugging.

import { VERSION } from './version.js';
import { newProject, normalizeProject, createStore, defaultRates } from './state.js';
import { resolveSpiral } from './spiral.js';
import { buildModel } from './geometry.js';
import { estimate } from './estimate.js';
import { codeCheck, codeBasis, worst } from './codecheck.js';
import { Viewer3D } from './viewer3d.js';
import { createStorage } from './storage.js';
import { bindForm } from './ui/forms.js';
import { renderPanel, onPanelCommit } from './ui/panel.js';
import { renderSummary } from './ui/summary.js';
import { openDialog, toast, confirmBox, download, pickFile } from './ui/dialogs.js';
import { money, esc, debounce } from './util.js';

const $ = (id) => document.getElementById(id);
const app = window.radiiflow = { rates: defaultRates(), tab: 'breakdown' };

function compute() {
  const p = app.store.project;
  app.layout = resolveSpiral(p.spiral);
  app.model = buildModel(app.layout, p.spiral, codeBasis(p.code));
  app.est = estimate(app.layout, app.model, app.rates, p.pricing, p.spiral);
  app.checks = codeCheck(app.layout, app.model, p.code);
}

function renderPanelNow() {
  const body = $('panel'), top = body.scrollTop;
  body.innerHTML = renderPanel(app.store.project, app.layout, app.model);
  body.scrollTop = top;
}

function renderRest() {
  const p = app.store.project, L = app.layout, E = app.est;
  app.viewer.update(L, app.model);
  $('summary').innerHTML = renderSummary(p, L, app.model, E, app.checks, app.tab);
  $('tbTotal').textContent = money(E.primary.total);
  $('tbPer').textContent = `${money(E.perRiser)} / riser · ${L.n}R`;
  const w = worst(app.checks), chip = $('codeChip');
  chip.className = `codechip ${w === 'pass' ? '' : w}`;
  $('codeChipTxt').textContent = w === 'pass' ? `${p.code} OK` : `${app.checks.filter((c) => c.level === 'fail').length || ''} ${w === 'fail' ? 'Fail' : 'Check'}`.trim();
  if (document.activeElement !== $('projName')) $('projName').value = p.meta.name;
  $('btnUndo').disabled = !app.store.canUndo(); $('btnRedo').disabled = !app.store.canRedo();
}

let raf = 0, panelDirty = false;
function schedule(panel = false) {
  panelDirty ||= panel;
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0; compute();
    if (panelDirty) { renderPanelNow(); panelDirty = false; }
    renderRest();
  });
}

const save = debounce(async () => {
  const p = app.store.project;
  try {
    await app.storage.saveProject(p, { total: app.est.primary.total, risers: app.layout.n, dia: app.layout.D });
    $('saveState').textContent = `Saved · ${app.storage.label}`;
  } catch (e) { $('saveState').textContent = 'Not saved'; toast(`Save failed: ${e.message}`); }
}, 700);

function load(p) { app.store.replace(normalizeProject(p)); }

// ---------------------------------------------------------------- bids
async function openBids() {
  const list = await app.storage.listProjects().catch(() => []);
  const rows = list.length ? list.map((x) => `<div class="projrow"><div><b>${esc(x.name || 'Untitled')}</b><span>${esc(x.client || '')} ${x.total ? '· ' + money(x.total) : ''} · ${new Date(x.updatedAt || 0).toLocaleDateString()}</span></div>
      <button class="btn small" data-open="${esc(x.id)}">Open</button><button class="btn small danger" data-del="${esc(x.id)}">Delete</button></div>`).join('') : '<p style="margin:0">No saved bids yet.</p>';
  const api = openDialog({ title: `Saved bids · ${app.storage.label}`, narrow: true, body: `<div class="projlist">${rows}</div>` });
  api.body.onclick = async (e) => {
    const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
    if (o) { const p = await app.storage.loadProject(o.dataset.open); if (p) { load(p); api.close(); } }
    if (d && await confirmBox('Delete this bid?', { ok: 'Delete', danger: true })) { await app.storage.deleteProject(d.dataset.del); openBids(); }
  };
}

// ---------------------------------------------------------------- changelog
function changelogHTML(md) {
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  let html = '', list = false;
  const endList = () => { if (list) { html += '</ul>'; list = false; } };
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { endList(); continue; }
    if (line.startsWith('### ')) { endList(); html += `<h3>${inline(line.slice(4))}</h3>`; }
    else if (line.startsWith('## ')) { endList(); html += `<h2>${inline(line.slice(3))}</h2>`; }
    else if (line.startsWith('# ')) { endList(); html += `<h1>${inline(line.slice(2))}</h1>`; }
    else if (line.startsWith('- ')) { if (!list) { html += '<ul>'; list = true; } html += `<li>${inline(line.slice(2))}</li>`; }
    else { endList(); html += `<p>${inline(line)}</p>`; }
  }
  endList();
  return html;
}
async function showChangelog() {
  try {
    const r = await fetch('CHANGELOG.md', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
    openDialog({ title: `RadiiFlow ${VERSION} — changelog`, body: `<div class="md">${changelogHTML(await r.text())}</div>` });
  } catch (err) {
    openDialog({ title: `RadiiFlow ${VERSION}`, narrow: true, body: `<p style="margin:0">Could not load the changelog: ${esc(err.message)}</p>` });
  }
}

// ---------------------------------------------------------------- boot
async function boot() {
  app.storage = await createStorage();
  app.store = createStore(newProject());
  app.viewer = new Viewer3D($('view3d'));
  const dark = matchMedia('(prefers-color-scheme: dark)');
  app.viewer.setTheme(dark.matches); dark.addEventListener?.('change', (e) => app.viewer.setTheme(e.matches));

  app.store.on((what) => {
    schedule(what !== 'project');
    if (what === 'project' || what === 'history') { $('saveState').textContent = 'Saving…'; save(); }
  });

  bindForm($('panel'), app.store, {
    onCommit: (path, value, kind) => {
      if (onPanelCommit(app.store, path, value)) return;
      if (kind !== 'text') schedule(true);
    },
  });

  $('projName').addEventListener('input', (e) => app.store.set('meta.name', e.target.value, { coalesce: true }));
  $('btnUndo').onclick = () => app.store.undo();
  $('btnRedo').onclick = () => app.store.redo();
  $('btnNew').onclick = async () => { if (await confirmBox('Start a new bid? This one stays saved.', { ok: 'New bid' })) load(newProject()); };
  $('btnOpen').onclick = openBids;
  $('btnExport').onclick = () => { const p = app.store.project; download(`${(p.meta.name || 'radiiflow-bid').replace(/[^\w\- ]+/g, '').trim() || 'radiiflow-bid'}.radiiflow.json`, JSON.stringify(p, null, 2), 'application/json'); };
  $('btnImport').onclick = async () => {
    const f = await pickFile('.json,application/json'); if (!f) return;
    try { const p = JSON.parse(await f.text()); if (p.app && p.app !== 'radiiflow') throw new Error('not a RadiiFlow bid'); load({ ...p, id: p.id || undefined }); toast('Bid imported'); }
    catch (e) { toast(`Could not import: ${e.message}`); }
  };
  $('codeChip').onclick = () => { app.tab = 'code'; renderRest(); };
  $('summary').addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]'); if (t) { app.tab = t.dataset.tab; renderRest(); return; }
    const m = e.target.closest('[data-method]'); if (m) { app.store.set('pricing.method', m.dataset.method, { coalesce: false }); schedule(true); }
  });
  document.querySelector('.stage-bar').addEventListener('click', (e) => {
    const c = e.target.closest('[data-cam]'); if (c) app.viewer.view(c.dataset.cam);
    const s = e.target.closest('[data-show]');
    if (s) {
      const on = s.getAttribute('aria-pressed') !== 'true'; s.setAttribute('aria-pressed', String(on));
      if (s.dataset.show === 'site') app.viewer.showSite = on; else app.viewer.showDims = on;
      schedule();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.target.matches('input, textarea, select')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); app.store.undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); app.store.redo(); }
  });
  const v = $('appVersion'); v.textContent = `v${VERSION}`; v.setAttribute('aria-label', `RadiiFlow version ${VERSION} — changelog`); v.onclick = showChangelog;

  schedule(true);
}

boot();
