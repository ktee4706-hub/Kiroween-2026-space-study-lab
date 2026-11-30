/**
 * src/ui/SandboxControls.js
 * Slider panel for the Orbital Sandbox.
 * Reads slider values, updates the OrbitalSandbox, and surfaces presets.
 */

import { PHYSICS } from '../core/constants.js';

export class SandboxControls {
  /**
   * @param {OrbitalSandbox} sandbox
   */
  constructor(sandbox) {
    this._sandbox = sandbox;
    this._panel   = document.getElementById('sandbox-panel');

    // Slider elements
    this._massSlider = document.getElementById('slider-mass');
    this._distSlider = document.getElementById('slider-dist');
    this._velSlider  = document.getElementById('slider-vel');

    // Value display elements
    this._massVal = document.getElementById('val-mass');
    this._distVal = document.getElementById('val-dist');
    this._velVal  = document.getElementById('val-vel');

    this._bind();
    this._sync();
  }

  show()  { this._panel?.classList.add('visible'); }
  hide()  { this._panel?.classList.remove('visible'); }

  _bind() {
    this._massSlider?.addEventListener('input', () => this._sync());
    this._distSlider?.addEventListener('input', () => this._sync());
    this._velSlider?.addEventListener('input', () => this._sync());

    // Preset buttons
    document.querySelectorAll('.preset-btn[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        this._sandbox.applyPreset(btn.dataset.preset);
        this._readBackFromSandbox();
      });
    });
  }

  _sync() {
    if (!this._massSlider) return;

    // Mass: logarithmic slider 23–32 (exponent)
    const massExp = parseFloat(this._massSlider.value);
    const mass_kg = Math.pow(10, massExp);
    if (this._massVal) this._massVal.textContent = `${mass_kg.toExponential(2)} kg`;

    // Distance: 1–200 AU (linear)
    const dist_AU = parseFloat(this._distSlider.value);
    if (this._distVal) this._distVal.textContent = `${dist_AU.toFixed(1)} AU`;

    // Velocity factor: 0–2× v_circular
    const vFactor = parseFloat(this._velSlider.value);
    if (this._velVal) this._velVal.textContent = `${vFactor.toFixed(2)}× v_circ`;

    this._sandbox.configure(mass_kg, dist_AU, vFactor);
  }

  _readBackFromSandbox() {
    // Reset sliders to defaults after preset
    if (this._massSlider) this._massSlider.value = '30';
    if (this._distSlider) this._distSlider.value = '10';
    if (this._velSlider)  this._velSlider.value  = '1.0';
    this._sync();
  }
}
