/**
 * src/core/Renderer.js
 * WebGL renderer with tuned UnrealBloom post-processing.
 * Bloom values are intentionally conservative: strength 0.55, threshold 0.45
 * so only genuinely bright emissive surfaces glow — no white-out of the scene.
 */

import * as THREE from '../../vendor/three.module.min.js';
import { EffectComposer } from '../../vendor/postprocessing/EffectComposer.js';
import { RenderPass }     from '../../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass} from '../../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass }     from '../../vendor/postprocessing/OutputPass.js';

export class Renderer {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias:       true,
        powerPreference: 'high-performance',
        alpha:           false,
      });
    } catch (e) {
      throw new Error(
        'WebGL 2 is unavailable. Enable hardware acceleration in your browser settings.'
      );
    }

    this.renderer = renderer;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Lower exposure (0.75 instead of 1.0) keeps bright objects from blowing out.
    // ReinhardToneMapping is gentler on star fields than ACES.
    this.renderer.toneMapping         = THREE.ReinhardToneMapping;
    this.renderer.toneMappingExposure  = 0.75;
    this.renderer.outputColorSpace    = THREE.SRGBColorSpace;

    const w = window.innerWidth  || 1280;
    const h = window.innerHeight || 720;
    this.renderer.setSize(w, h, false);

    // ── Post-processing ───────────────────────────────────────────────────
    this.composer = new EffectComposer(this.renderer);

    this._renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this.composer.addPass(this._renderPass);

    // Conservative bloom: only surfaces with luminance > 0.45 glow.
    // Strength 0.55 gives visible but not blown-out halos.
    this._bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      0.55,   // strength  (was 1.4 — caused white glare)
      0.5,    // radius
      0.45    // threshold (was 0.2 — everything bloomed)
    );
    this.composer.addPass(this._bloomPass);

    this._outputPass = new OutputPass();
    this.composer.addPass(this._outputPass);
  }

  setSceneCamera(scene, camera) {
    this._renderPass.scene  = scene;
    this._renderPass.camera = camera;
  }

  setBloom(strength, radius, threshold) {
    this._bloomPass.strength  = strength;
    this._bloomPass.radius    = radius;
    this._bloomPass.threshold = threshold;
  }

  setPixelRatio(dpr) {
    this.renderer.setPixelRatio(dpr);
    this.composer.setPixelRatio(dpr);
  }

  setSize(width, height) {
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
    if (this._bloomPass.resolution) {
      this._bloomPass.resolution.set(width, height);
    }
  }

  render() {
    if (this._renderPass.scene && this._renderPass.camera) {
      this.composer.render();
    }
  }

  dispose() {
    this.composer.dispose();
    this.renderer.dispose();
  }
}
