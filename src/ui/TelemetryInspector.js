/**
 * src/ui/TelemetryInspector.js
 *
 * Click-to-inspect: opens a glassmorphism telemetry card anchored near the click.
 * Hover-tooltip:   lightweight name + type tooltip follows the cursor over objects.
 *
 * Both are purely DOM-based overlays over the canvas — zero external deps.
 */

import { CATALOGUE_MAP } from '../data/catalogue.js';
import { computeTelemetry, worldToCoords } from '../modules/RelativityCalc.js';

export class TelemetryInspector {
  constructor() {
    this._panel   = document.getElementById('telemetry-inspector');
    this._tooltip = this._createTooltip();
    this._reticle = null;
    this._active  = false;
    this._bindClose();
  }

  // ── Hover tooltip ─────────────────────────────────────────────────────────

  _createTooltip() {
    const el = document.createElement('div');
    el.id = 'orion-tooltip';
    el.style.cssText = [
      'position:fixed',
      'pointer-events:none',
      'z-index:30',
      'padding:5px 10px',
      'background:rgba(5,12,28,0.88)',
      'border:1px solid rgba(79,195,247,0.4)',
      'border-radius:6px',
      'backdrop-filter:blur(8px)',
      '-webkit-backdrop-filter:blur(8px)',
      'font-family:var(--font-main,system-ui,sans-serif)',
      'font-size:0.76rem',
      'color:#C9D6E3',
      'white-space:nowrap',
      'opacity:0',
      'transition:opacity 0.12s ease',
      'transform:translate(14px,-50%)',
    ].join(';');
    document.getElementById('hud')?.appendChild(el);
    return el;
  }

  /**
   * Show hover tooltip near the cursor.
   * @param {string} catalogueId
   * @param {{x:number,y:number}} pos  — screen coords
   */
  showTooltip(catalogueId, pos) {
    const entry = CATALOGUE_MAP.get(catalogueId);
    if (!entry) { this.hideTooltip(); return; }

    this._tooltip.innerHTML =
      `<strong style="color:#4FC3F7">${_esc(entry.name)}</strong>` +
      `<span style="color:#7B9EB8;margin-left:6px">${_esc(entry.classification)}</span>`;

    this._tooltip.style.left    = `${pos.x}px`;
    this._tooltip.style.top     = `${pos.y}px`;
    this._tooltip.style.opacity = '1';
  }

  hideTooltip() {
    this._tooltip.style.opacity = '0';
  }

  // ── Click card ────────────────────────────────────────────────────────────

  _bindClose() {
    const closeBtn = this._panel?.querySelector('.tel-close');
    closeBtn?.addEventListener('click', () => this.hide());
  }

  /**
   * Open the inspector for a named catalogue entry.
   * @param {string}         catalogueId
   * @param {{x:number,y:number}} screenPos
   * @param {object}         [opts] — { centralMass_kg }
   */
  showForObject(catalogueId, screenPos, opts = {}) {
    const entry = CATALOGUE_MAP.get(catalogueId);
    if (!entry) return;
    const tel = computeTelemetry(entry, opts);
    this._render(tel, screenPos);
    this.hideTooltip();
  }

  /**
   * Open the inspector for an empty-space click with coordinate info.
   * @param {THREE.Vector3} worldPos
   * @param {{x:number,y:number}} screenPos
   */
  showForSpace(worldPos, screenPos) {
    const coords = worldToCoords(worldPos);
    const tel = {
      name:            'Deep Space',
      classification:  'Empty Galactic Coordinate',
      ra:              coords.ra,
      dec:             coords.dec,
      gal_coords:      `ℓ ${coords.l}, b ${coords.b}`,
      mass_solar:      '—',
      mass_kg:         '—',
      radius_km:       '—',
      mean_density:    '—',
      surface_gravity: '—',
      escape_velocity: '—',
      schwarzschild_r: '—',
      orbital_period:  '—',
      notes: 'You are pointing at an empty region of the galactic coordinate grid. ' +
             'The coordinates shown are the estimated Right Ascension, Declination, and ' +
             'Galactic longitude/latitude for this direction. No catalogued objects reside ' +
             'at this exact position, but the Milky Way contains 100–400 billion stars — ' +
             'the nearest uncharted system may lie only a few light-years away.',
    };
    this._render(tel, screenPos);
  }

  _render(tel, screenPos) {
    if (!this._panel) return;

    this._panel.innerHTML = `
      <div class="tel-header">
        <div>
          <div class="tel-name">${_esc(tel.name)}</div>
          <div class="tel-type">${_esc(tel.classification)}</div>
        </div>
        <button class="tel-close" aria-label="Close telemetry panel">✕</button>
      </div>

      <div class="tel-coords">
        <div><span>RA</span>${_esc(tel.ra)}</div>
        <div><span>Dec</span>${_esc(tel.dec)}</div>
        <div><span>Gal.</span>${_esc(tel.gal_coords)}</div>
      </div>

      <div class="tel-grid">
        ${_metric('Mass', `${_esc(tel.mass_solar)} M☉`)}
        ${_metric('Mass (kg)', _esc(tel.mass_kg))}
        ${_metric('Radius', `${_esc(tel.radius_km)} km`)}
        ${_metric('Mean Density', _esc(tel.mean_density))}
        ${_metric('Surface Gravity', _esc(tel.surface_gravity))}
        ${_metric('Escape Velocity', _esc(tel.escape_velocity), true)}
        ${_metric('Schwarzschild r', _esc(tel.schwarzschild_r), true)}
        ${_metric('Orbital Period', _esc(tel.orbital_period))}
      </div>

      <hr class="tel-divider"/>
      <div class="tel-notes">${_esc(tel.notes)}</div>
    `;

    this._bindClose();
    this._positionPanel(screenPos);
    this._panel.classList.add('visible');
    this._active = true;
    this._placeReticle(screenPos);
  }

  _positionPanel(screenPos) {
    // Panel dimensions (matches CSS max-width)
    const PW = 370, PH = 450;
    const vw = window.innerWidth, vh = window.innerHeight;

    // Prefer right of click; fall back to left
    let px = screenPos.x + 22;
    if (px + PW > vw - 10) px = screenPos.x - PW - 22;
    px = Math.max(10, px);

    // Centre vertically on click point, clamped to viewport
    let py = screenPos.y - PH / 2;
    py = Math.max(10, Math.min(py, vh - PH - 10));

    this._panel.style.left = `${px}px`;
    this._panel.style.top  = `${py}px`;
  }

  _placeReticle(pos) {
    if (this._reticle) this._reticle.remove();
    const el  = document.createElement('div');
    el.className   = 'reticle';
    el.style.left  = `${pos.x}px`;
    el.style.top   = `${pos.y}px`;
    el.style.position = 'fixed';
    el.style.zIndex   = '15';
    document.getElementById('hud').appendChild(el);
    this._reticle = el;
  }

  hide() {
    this._panel?.classList.remove('visible');
    this._reticle?.remove();
    this._reticle = null;
    this._active  = false;
  }

  get active() { return this._active; }
}

// ── Helpers ───────────────────────────────────────────────────────────────

function _esc(str) {
  if (str == null) return '—';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _metric(label, value, highlight = false) {
  return `
    <div class="tel-metric">
      <div class="tel-metric-label">${label}</div>
      <div class="tel-metric-value${highlight ? ' highlight' : ''}">${value}</div>
    </div>`;
}
