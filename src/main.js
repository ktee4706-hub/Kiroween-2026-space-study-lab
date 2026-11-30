/**
 * src/main.js
 * Application entry point.
 * Instantiates App, drives the loading bar, and guarantees the
 * loading screen is always dismissed (success or failure).
 */

import { App } from './core/App.js';

const canvas  = document.getElementById('orion-canvas');
const loading = document.getElementById('loading-screen');
const fill    = document.querySelector('.loading-bar-fill');
const status  = document.querySelector('.loading-status');

function setProgress(pct, msg) {
  if (fill)   fill.style.width   = `${pct}%`;
  if (status) status.textContent = msg;
}

function hideLoading() {
  if (!loading) return;
  loading.classList.add('fade-out');
  // Remove from DOM after the CSS opacity transition (0.6 s)
  setTimeout(() => { loading.remove(); }, 700);
}

function showFatalError(err) {
  const fb = document.getElementById('webgl-fallback');
  if (fb) {
    fb.classList.add('visible');
    fb.innerHTML = `
      <div>
        <h2 style="color:#EF5350;margin-bottom:1rem;">Failed to Initialise</h2>
        <p style="max-width:460px;line-height:1.7;">
          ORION-NEXUS requires WebGL 2 with hardware acceleration.<br>
          Try Chrome 90+, Firefox 90+, or Edge 90+ — and ensure
          "Use hardware acceleration" is enabled in browser settings.
        </p>
        <p style="margin-top:1rem;font-size:0.82rem;color:#EF5350;font-family:monospace;">
          ${String(err?.message ?? err).replace(/</g,'&lt;')}
        </p>
      </div>
    `;
  }
  hideLoading();
}

async function boot() {
  // Safety timeout — loading screen can never hang longer than 8 s
  const safetyTimer = setTimeout(() => {
    console.warn('[ORION-NEXUS] Safety timeout: forcing loading screen dismissal');
    hideLoading();
  }, 8000);

  try {
    setProgress(10, 'Initialising WebGL renderer…');
    await _tick();

    setProgress(25, 'Building galaxy particle system…');
    await _tick();

    const app = new App(canvas);

    setProgress(60, 'Loading astronomical catalogue…');
    await _tick();

    setProgress(85, 'Compiling shaders…');
    await _tick();

    setProgress(100, 'Ready — welcome to ORION-NEXUS');
    await _tick();

    clearTimeout(safetyTimer);
    hideLoading();

    // Expose for DevTools debugging only
    window.__ORION__ = app;

  } catch (err) {
    clearTimeout(safetyTimer);
    console.error('[ORION-NEXUS] Boot failed:', err);
    showFatalError(err);
  }
}

/** Yield one rAF tick so the browser can repaint the loading bar. */
function _tick() {
  return new Promise(resolve => requestAnimationFrame(resolve));
}

boot();
