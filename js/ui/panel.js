// filename: js/ui/panel.js
// The left pane: one scrolling questionnaire for the spiral stair, built from
// FlowCore's form kit. Every field binds to a project path; the store does the rest.

import { useProject, fLen, fNum, fText, fSelect, fSeg, fToggle } from './forms.js';
import { SECTIONS, DIAMETERS, TREAD_ANGLES, CODE_BASES, RATES } from '../data/rates.js';
import { ftIn, inch } from '../util.js';

const opts = (use) => SECTIONS.filter((s) => s.use === use).map((s) => [s.key, s.label]);

export function renderPanel(p, L, M) {
  useProject(p);
  const dia = !p.spiral._custom && DIAMETERS.includes(+p.spiral.dia) ? String(p.spiral.dia) : 'custom';
  return `
  <div class="sec"><h3>Job</h3>
    ${fText('meta.name', 'Bid name')}
    <div class="row2">${fText('meta.client', 'Customer')}${fText('meta.site', 'Site')}</div>
  </div>

  <div class="sec"><h3>Size</h3>
    ${fLen('spiral.ftf', 'Floor to floor (finished)', { min: 60, max: 360, step: 1, help: 'Top of the lower floor to top of the upper floor.' })}
    ${fSelect('spiral._dia', 'Outside diameter', [...DIAMETERS.map((d) => [String(d), ftIn(d)]), ['custom', 'Custom…']], { dflt: dia })}
    ${dia === 'custom' ? fLen('spiral.dia', 'Custom diameter', { min: 36, max: 120, step: 1 }) : ''}
    ${fSeg('spiral.turn', 'Walking up, it turns', [['ccw', 'Counter-clockwise'], ['cw', 'Clockwise']])}
  </div>

  <div class="sec"><h3>Treads</h3>
    ${fSelect('spiral.treadAngle', 'Tread angle', TREAD_ANGLES.map(([a, l]) => [String(a), l]), { num: true, dflt: String(p.spiral.treadAngle) })}
    ${fLen('spiral.targetRiser', 'Riser — no more than', { min: 5, max: 12, step: 0.125, right: `${L.n} risers @ ${inch(L.riser)}` })}
    ${fSelect('spiral.tread', 'Tread plate', opts('tread'))}
    ${fSelect('spiral.stiffener', 'Stiffener under nosing', opts('stiffener'))}
  </div>

  <div class="sec"><h3>Column</h3>
    ${fSelect('spiral.column', 'Center column', opts('column'))}
    ${fSeg('spiral.mount', 'Treads attach', [['welded', 'Welded to column'], ['hub', 'Stacked hub sleeves']], { help: L.hub ? `Hubs: ${L.hub.label}. The tread's narrow edge moves out to the hub face.` : '' })}
  </div>

  <div class="sec"><h3>Guard &amp; rail</h3>
    ${fLen('spiral.railHeight', 'Handrail height above nosing', { min: 30, max: 42, step: 0.25 })}
    ${fSelect('spiral.rail', 'Rail (rolled helical)', opts('rail'))}
    ${fSelect('spiral.picket', 'Balusters', opts('picket'))}
    ${fSelect('spiral.balusters', 'Balusters per tread', [['0', `Auto — ${M.k} to meet the opening`], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']], { num: true, dflt: String(p.spiral.balusters) })}
  </div>

  <div class="sec"><h3>Top landing</h3>
    ${fLen('spiral.landingSize', 'Platform size (square)', { min: 0, max: 72, step: 1, help: `0 = auto (radius + 1"). Now ${ftIn(L.landing.side)} × ${ftIn(L.landing.side)}; it fills one corner of a ${ftIn(L.opening)} square floor opening.` })}
    ${fToggle('spiral.wellRail', 'Well rail around the floor opening', { help: M.well ? `${ftIn(M.wellLen)} of guard on the upper floor` : 'Off — walls or other guards close the opening' })}
  </div>

  <div class="sec"><h3>Code basis</h3>
    ${fSelect('code', 'Screen against', Object.entries(CODE_BASES).map(([k, b]) => [k, b.label]))}
  </div>

  <div class="sec"><h3>Pricing</h3>
    ${fSeg('pricing.method', 'Supply', [['fab', 'Fabricate'], ['kit', 'Buy out a kit']], { help: 'Both are always priced — compare them in the estimate.' })}
    ${fSeg('pricing.rolling', 'Roll the helical rail', [['outside', 'Send out to roller'], ['inHouse', 'Roll in-house']])}
    ${fSelect('pricing.finish', 'Finish', Object.entries(RATES.finish).map(([k, f]) => [k, f.label]))}
    ${fToggle('pricing.install', 'Include field install')}
  </div>

  <div class="facts">
    <span>Rotation, first tread to landing</span><span class="n">${L.rotation}°</span>
    <span>Treads per full turn</span><span class="n">${(+L.stepsPerTurn.toFixed(2))}</span>
    <span>Floor opening (min)</span><span class="n">${ftIn(L.opening)} sq.</span>
    <span>Helical rail</span><span class="n">${ftIn(L.rail3.len)}</span>
  </div>`;
}

/** The diameter dropdown writes a pseudo-path; map it to spiral.dia. */
export function onPanelCommit(store, path, value) {
  if (path === 'spiral._dia') {
    store.mutate((p) => { delete p.spiral._dia; if (value !== 'custom') p.spiral.dia = +value; else if (!p.spiral.dia) p.spiral.dia = 60; p.spiral._custom = value === 'custom'; });
    return true;
  }
  return false;
}
