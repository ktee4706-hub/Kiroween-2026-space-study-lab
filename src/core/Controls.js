/**
 * src/core/Controls.js
 * OrbitControls wrapper with a Scale FSM and camera easing tween.
 * States: GALACTIC | STELLAR | COMPACT | SURFACE
 */

import { OrbitControls } from '../../vendor/controls/OrbitControls.js';

export const SCALE = Object.freeze({
  GALACTIC: 'GALACTIC',
  STELLAR:  'STELLAR',
  COMPACT:  'COMPACT',
  SURFACE:  'SURFACE',
});

// Orbit distance limits per scale
const LIMITS = {
  GALACTIC: { min: 10,  max: 300 },
  STELLAR:  { min: 1,   max: 120 },
  COMPACT:  { min: 0.5, max: 50  },
  SURFACE:  { min: 0.1, max: 10  },
};

export class Controls {
  /**
   * @param {THREE.Camera} camera
   * @param {HTMLElement}  domElement
   */
  constructor(camera, domElement) {
    this._camera = camera;
    this._state  = SCALE.GALACTIC;
    this._onTransitionCB = null;

    this.orbitControls = new OrbitControls(camera, domElement);
    this.orbitControls.enableDamping     = true;
    this.orbitControls.dampingFactor     = 0.06;
    this.orbitControls.screenSpacePanning = false;
    this.orbitControls.zoomSpeed         = 1.2;
    this._applyLimits(SCALE.GALACTIC);

    // Tween state
    this._tween = null;
  }

  get scale() { return this._state; }

  /** Register a callback triggered on scale state change. */
  onScaleTransition(cb) { this._onTransitionCB = cb; }

  /**
   * Transition camera to a new position with an eased tween.
   * Allows re-transition to the same scale (e.g. switching sub-scenes).
   */
  transitionTo(newScale, targetPosition, duration = 1.0) {
    const old = this._state;
    this._state = newScale;
    this._applyLimits(newScale);

    this._tween = {
      from:     this._camera.position.clone(),
      to:       targetPosition.clone(),
      progress: 0,
      duration,
      cb: () => { if (this._onTransitionCB) this._onTransitionCB(newScale, old); },
    };
  }

  /** Call once per frame from the main loop. @param {number} dt seconds */
  update(dt) {
    if (this._tween) {
      const t = this._tween;
      t.progress += dt / t.duration;
      if (t.progress >= 1) {
        this._camera.position.copy(t.to);
        this.orbitControls.target.set(0, 0, 0);
        t.cb?.();
        this._tween = null;
      } else {
        const ease = _easeInOutCubic(t.progress);
        this._camera.position.lerpVectors(t.from, t.to, ease);
      }
    }
    this.orbitControls.update();
  }

  dispose() { this.orbitControls.dispose(); }

  _applyLimits(scale) {
    const lim = LIMITS[scale] ?? LIMITS.GALACTIC;
    this.orbitControls.minDistance = lim.min;
    this.orbitControls.maxDistance = lim.max;
  }
}

/** Smooth ease-in-out cubic: f(0)=0, f(1)=1. */
function _easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
