/**
 * src/modules/Pulsar.js
 * Crab Pulsar — PSR B0531+21
 *
 * Visual:
 *  - Neutron star sphere with surface shimmer
 *  - Twin relativistic emission jets that sweep around the spin axis
 *  - Toroidal magnetosphere ring
 *  - Expanding supernova-remnant shell with animated opacity
 *  - Rotation: 30.2 rev/s (capped to a visually clear 2 rev/s at 1× time-warp;
 *    fast enough to look rapid without flickering at 60 FPS)
 *
 * Audio (Web Audio API, zero external files):
 *  - Synthesised radio-pulse click every rotation period (33 ms real-time at 1×)
 *  - AudioContext created lazily on first user interaction
 *  - PulsarSound.toggle() / .mute / .unmute used by HUD sound button
 */

import * as THREE from '../../vendor/three.module.min.js';

// Spin: 2 full revolutions per second at timeWarp=1 (visually clear at 60 FPS).
// Real Crab Pulsar is 30.2 Hz — that's invisible at 60 FPS (looks still due to aliasing).
const VISUAL_RPS     = 2.0;    // rotations per second (visual)
const PULSE_HZ       = 30.2;   // audio pulse rate (real physics)
const PULSAR_R       = 1.0;    // scene units
const JET_LENGTH     = 18.0;
const NEBULA_R_INNER = 5.0;
const NEBULA_R_OUTER = 9.0;

export class Pulsar {
  constructor() {
    this._group  = new THREE.Group();
    this._meshes = [];
    this._time   = 0;
    this._sound  = new PulsarSound(PULSE_HZ);

    this._build();
  }

  get object3D()  { return this._group; }
  get sound()     { return this._sound; }

  _build() {
    // ── Neutron star body ─────────────────────────────────────────────────
    const starGeo = new THREE.SphereGeometry(PULSAR_R, 32, 32);
    const starMat = new THREE.MeshStandardMaterial({
      color:             0xB0D8F0,
      emissive:          new THREE.Color(0x1166AA),
      emissiveIntensity: 2.0,
      roughness:         0.1,
      metalness:         0.9,
    });
    this._starMesh = new THREE.Mesh(starGeo, starMat);
    this._starMesh.userData.id          = 'pulsar_psr';
    this._starMesh.userData.catalogueId = 'pulsar_psr';
    this._group.add(this._starMesh);
    this._meshes.push({ geo: starGeo, mat: starMat });

    // ── Spin axis indicator (thin bright pole line) ───────────────────────
    const axisGeo = new THREE.CylinderGeometry(0.025, 0.025, PULSAR_R * 2.4, 6);
    const axisMat = new THREE.MeshBasicMaterial({ color: 0xAADDFF });
    const axis    = new THREE.Mesh(axisGeo, axisMat);
    this._group.add(axis);
    this._meshes.push({ geo: axisGeo, mat: axisMat });

    // ── Twin emission jets ────────────────────────────────────────────────
    // Jets live in a sub-group that rotates around Y (spin axis)
    this._jetGroup = new THREE.Group();
    this._group.add(this._jetGroup);

    this._jets = [];
    for (const sign of [1, -1]) {
      const jet = this._makeJet(sign);
      this._jetGroup.add(jet.group);
      this._jets.push(jet);
    }

    // ── Toroidal magnetosphere ────────────────────────────────────────────
    const torusGeo = new THREE.TorusGeometry(PULSAR_R * 2.0, 0.18, 12, 60);
    const torusMat = new THREE.MeshBasicMaterial({
      color:       0x0088FF,
      transparent: true,
      opacity:     0.35,
    });
    const torus = new THREE.Mesh(torusGeo, torusMat);
    torus.rotation.x = Math.PI / 2;
    this._group.add(torus);
    this._torusMat = torusMat;
    this._meshes.push({ geo: torusGeo, mat: torusMat });

    // Inner magnetosphere glow (back-face sphere)
    const atmGeo = new THREE.SphereGeometry(PULSAR_R * 2.2, 16, 16);
    const atmMat = new THREE.MeshBasicMaterial({
      color:       0x0055AA,
      transparent: true,
      opacity:     0.08,
      side:        THREE.BackSide,
    });
    this._group.add(new THREE.Mesh(atmGeo, atmMat));
    this._meshes.push({ geo: atmGeo, mat: atmMat });

    // ── Supernova remnant shell ───────────────────────────────────────────
    // Two concentric shells with different base opacities for depth
    this._nebulaMats = [];
    const shellDefs = [
      { r: NEBULA_R_INNER, color: 0xFF4040, baseOp: 0.055 },
      { r: NEBULA_R_OUTER, color: 0xCC6622, baseOp: 0.038 },
    ];
    for (const def of shellDefs) {
      const geo = new THREE.SphereGeometry(def.r, 32, 32);
      const mat = new THREE.MeshBasicMaterial({
        color:       def.color,
        transparent: true,
        opacity:     def.baseOp,
        side:        THREE.BackSide,
        wireframe:   false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this._group.add(mesh);
      this._nebulaMats.push({ mat, base: def.baseOp });
      this._meshes.push({ geo, mat });
    }

    // Wireframe overlay on outer shell for structure
    const wireGeo = new THREE.SphereGeometry(NEBULA_R_OUTER + 0.1, 18, 12);
    const wireMat = new THREE.MeshBasicMaterial({
      color:     0xFF6633,
      wireframe: true,
      transparent: true,
      opacity:   0.04,
    });
    this._group.add(new THREE.Mesh(wireGeo, wireMat));
    this._meshes.push({ geo: wireGeo, mat: wireMat });
  }

  _makeJet(sign) {
    const group = new THREE.Group();

    // Core beam — narrow bright cone
    const coreGeo = new THREE.ConeGeometry(0.07, JET_LENGTH, 12, 1, true);
    const coreMat = new THREE.MeshBasicMaterial({
      color:       0x88CCFF,
      transparent: true,
      opacity:     0.9,
      side:        THREE.DoubleSide,
      depthWrite:  false,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = (JET_LENGTH / 2 + PULSAR_R) * sign;
    if (sign < 0) core.rotation.z = Math.PI;
    group.add(core);

    // Halo beam — wider, dimmer
    const haloGeo = new THREE.ConeGeometry(0.28, JET_LENGTH * 0.72, 10, 1, true);
    const haloMat = new THREE.MeshBasicMaterial({
      color:       0x2255DD,
      transparent: true,
      opacity:     0.28,
      side:        THREE.DoubleSide,
      depthWrite:  false,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = (JET_LENGTH * 0.36 + PULSAR_R) * sign;
    if (sign < 0) halo.rotation.z = Math.PI;
    group.add(halo);

    this._meshes.push({ geo: coreGeo, mat: coreMat }, { geo: haloGeo, mat: haloMat });
    return { group, coreMat, haloMat };
  }

  update(dt, timeWarp = 1) {
    // timeWarp is applied to visual spin but audio always fires at real-time intervals
    this._time += dt;
    const visualDt = dt * Math.max(timeWarp, 1);

    // ── Spin the jet group around Y axis ─────────────────────────────────
    // 2π * VISUAL_RPS radians per second
    this._jetGroup.rotation.y += visualDt * Math.PI * 2 * VISUAL_RPS;
    // Counter-rotate the star body slightly for surface shimmer
    this._starMesh.rotation.y  += visualDt * Math.PI * 2 * VISUAL_RPS * 0.15;

    // ── Jet pulse — synced to beam sweep ─────────────────────────────────
    // Pulse opacity based on beam angle pointing toward camera-ish direction
    const sweep = this._jetGroup.rotation.y;
    const beamFacing = Math.abs(Math.cos(sweep));  // 1 when jet faces viewer
    for (const jet of this._jets) {
      const p = 0.6 + 0.4 * beamFacing;
      jet.coreMat.opacity = p * 0.9;
      jet.haloMat.opacity = p * 0.28;
    }

    // ── Toroidal magnetosphere shimmer ────────────────────────────────────
    this._torusMat.opacity = 0.28 + 0.12 * Math.sin(this._time * 4.0);

    // ── Nebula shell breathing ────────────────────────────────────────────
    for (const { mat, base } of this._nebulaMats) {
      mat.opacity = base + base * 0.5 * Math.sin(this._time * 0.7);
    }

    // ── Star surface shimmer ──────────────────────────────────────────────
    const starMat = this._starMesh.material;
    starMat.emissiveIntensity = 1.6 + 0.5 * Math.sin(this._time * 20.0 * Math.PI * 2 * VISUAL_RPS);

    // ── Audio ─────────────────────────────────────────────────────────────
    this._sound.tick(dt);
  }

  dispose() {
    this._sound.dispose();
    for (const { geo, mat } of this._meshes) {
      geo?.dispose();
      mat?.dispose();
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PulsarSound — Web Audio API synthesised radio pulse, zero audio files
// ─────────────────────────────────────────────────────────────────────────────

export class PulsarSound {
  constructor(hz = 30.2) {
    this._hz        = hz;
    this._period    = 1.0 / hz;   // seconds between pulses
    this._accum     = 0;
    this._ctx       = null;       // AudioContext — created lazily
    this._muted     = true;       // off by default; user must enable
    this._gainNode  = null;
  }

  /** Call once per frame with real dt (not time-warped). */
  tick(dt) {
    if (this._muted) return;
    this._accum += dt;
    if (this._accum >= this._period) {
      this._accum -= this._period;
      this._firePulse();
    }
  }

  get muted() { return this._muted; }

  unmute() {
    this._muted = false;
    this._ensureContext();
  }

  mute() {
    this._muted = true;
  }

  toggle() {
    if (this._muted) this.unmute();
    else             this.mute();
    return !this._muted;
  }

  _ensureContext() {
    if (this._ctx) return;
    try {
      this._ctx      = new (window.AudioContext || window.webkitAudioContext)();
      this._gainNode = this._ctx.createGain();
      this._gainNode.gain.value = 0.18;
      this._gainNode.connect(this._ctx.destination);
    } catch (e) {
      console.warn('[Pulsar] Web Audio not available:', e.message);
      this._muted = true;
    }
  }

  _firePulse() {
    if (!this._ctx || this._ctx.state === 'suspended') {
      this._ctx?.resume();
      return;
    }
    const now = this._ctx.currentTime;

    // Short band-pass filtered noise burst — sounds like a radio pulse click
    const bufLen  = this._ctx.sampleRate * 0.012;  // 12 ms
    const buffer  = this._ctx.createBuffer(1, bufLen, this._ctx.sampleRate);
    const data    = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.25));
    }

    const src    = this._ctx.createBufferSource();
    src.buffer   = buffer;

    // Band-pass 400–900 Hz — classic radio dispersion chirp timbre
    const bpf    = this._ctx.createBiquadFilter();
    bpf.type     = 'bandpass';
    bpf.frequency.value = 650;
    bpf.Q.value  = 1.4;

    src.connect(bpf);
    bpf.connect(this._gainNode);
    src.start(now);
    src.stop(now + 0.015);
  }

  dispose() {
    this._ctx?.close();
    this._ctx = null;
  }
}
