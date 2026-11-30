/**
 * src/ui/HUD.js
 * Persistent heads-up display overlay.
 * Manages: FPS counter, time-warp buttons, scale bar, scene name, coords.
 */

export class HUD {
  /**
   * @param {object} opts
   * @param {function} opts.onTimeWarpChange — called with (warpValue: number)
   */
  constructor(opts = {}) {
    this._onTimeWarpChange = opts.onTimeWarpChange ?? (() => {});
    this._timeWarp = 1;
    this._fpsSamples = new Float32Array(60);
    this._fpsCursor  = 0;
    this._fpsCount   = 0;

    // DOM refs
    this._fpsEl    = document.getElementById('fps-counter');
    this._scaleEl  = document.getElementById('scale-label');
    this._svgEl    = document.getElementById('scale-bar-svg');
    this._barLabel = document.getElementById('scale-bar-label');
    this._sceneName = document.getElementById('active-scene-name');
    this._coordsEl  = document.getElementById('camera-coords');

    this._bindWarpButtons();
  }

  _bindWarpButtons() {
    const btns = document.querySelectorAll('.warp-btn');
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const val = parseInt(btn.dataset.warp, 10);
        this._timeWarp = val;
        btns.forEach(b => b.classList.toggle('active', b === btn));
        this._onTimeWarpChange(val);
      });
    });
    // Set initial active state
    document.querySelector('.warp-btn[data-warp="1"]')?.classList.add('active');
  }

  get timeWarp() { return this._timeWarp; }

  /**
   * Update scale label (top-left).
   * @param {string} label  e.g. "Galactic Scale"
   */
  setScaleLabel(label) {
    if (this._scaleEl) this._scaleEl.textContent = label;
  }

  /**
   * Update the dynamic scale bar.
   * @param {number} lengthScene — bar length in scene units
   * @param {string} realLabel   — human label e.g. "10,000 ly"
   * @param {number} pixelWidth  — SVG pixel width for the bar
   */
  updateScaleBar(lengthScene, realLabel, pixelWidth = 160) {
    if (this._svgEl) {
      this._svgEl.setAttribute('viewBox', `0 0 ${pixelWidth + 10} 20`);
      this._svgEl.setAttribute('width',  `${pixelWidth + 10}px`);
      this._svgEl.setAttribute('height', '20px');
      this._svgEl.innerHTML = `
        <line x1="5" y1="10" x2="${5 + pixelWidth}" y2="10" stroke="#4FC3F7" stroke-width="2"/>
        <line x1="5" y1="5"  x2="5"  y2="15" stroke="#4FC3F7" stroke-width="1.5"/>
        <line x1="${5 + pixelWidth}" y1="5" x2="${5 + pixelWidth}" y2="15" stroke="#4FC3F7" stroke-width="1.5"/>
      `;
    }
    if (this._barLabel) this._barLabel.textContent = realLabel;
  }

  /** Update scene name (bottom-right). */
  setSceneName(name) {
    if (this._sceneName) this._sceneName.textContent = name;
  }

  /** Update camera coordinates display. */
  setCameraCoords(x, y, z, unit = 'ly') {
    if (!this._coordsEl) return;
    const fmt = n => n.toFixed(1);
    this._coordsEl.textContent = `x: ${fmt(x)} · y: ${fmt(y)} · z: ${fmt(z)} (${unit})`;
  }

  /**
   * Record one frame and update the rolling FPS display.
   * @param {number} dt — frame delta in seconds
   */
  recordFrame(dt) {
    if (dt <= 0) return;
    this._fpsSamples[this._fpsCursor % 60] = 1 / dt;
    this._fpsCursor++;
    this._fpsCount = Math.min(this._fpsCount + 1, 60);

    if (this._fpsCursor % 10 === 0 && this._fpsEl) {
      let sum = 0;
      for (let i = 0; i < this._fpsCount; i++) sum += this._fpsSamples[i];
      const fps = (sum / this._fpsCount) | 0;
      this._fpsEl.textContent = `${fps} FPS`;
      this._fpsEl.style.color = fps >= 55 ? '#66BB6A' : fps >= 30 ? '#FFD54F' : '#EF5350';
    }
  }

  /**
   * Push live sandbox data to readout.
   * @param {{ v, F, KE, PE, E, r }} data
   */
  updateSandboxReadout(data) {
    _setElText('readout-v',  `${(data.v / 1e3).toExponential(3)} km/s`);
    _setElText('readout-f',  `${data.F.toExponential(3)} N`);
    _setElText('readout-ke', `${data.KE.toExponential(3)} J`);
    _setElText('readout-pe', `${data.PE.toExponential(3)} J`);
    _setElText('readout-e',  `${data.E.toExponential(3)} J`);
  }
}

function _setElText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}
