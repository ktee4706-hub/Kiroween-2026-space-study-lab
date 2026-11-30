/**
 * src/modules/OrbitalSandbox.js
 * Interactive orbital mechanics simulator.
 * - Velocity Verlet integrator with adaptive time-step
 * - Renders central body, orbiter, and 500-point trail
 * - Streams live energy/force data to callback
 */

import * as THREE from '../../vendor/three.module.min.js';
import { PHYSICS } from '../core/constants.js';

const TRAIL_LENGTH = 500;
const EPS_STEP     = 1e-5;   // per-step error threshold

export class OrbitalSandbox {
  /**
   * @param {function} onReadout — called each frame with { v, F, KE, PE, E }
   */
  constructor(onReadout) {
    this._group      = new THREE.Group();
    this._meshes     = [];
    this._onReadout  = onReadout ?? (() => {});
    this._time       = 0;

    // State in scene units (1 unit = 1 AU in sandbox)
    this._pos  = new THREE.Vector2(10, 0);  // orbiter position (XY plane)
    this._vel  = new THREE.Vector2(0, 0);   // orbiter velocity (scene units/s)
    this._centralMass_kg = PHYSICS.M_SUN;
    this._orbiterMass_kg = 1e20;            // negligible
    this._sceneAU = PHYSICS.AU_SCENE;       // scene units per AU

    // Trail storage
    this._trail   = [];
    this._trailGeo = null;
    this._trailMat = null;
    this._trailLine = null;

    this._build();
    this.applyPreset('circular');
  }

  get object3D() { return this._group; }

  _build() {
    // Central body
    const cGeo = new THREE.SphereGeometry(1.2, 24, 24);
    const cMat = new THREE.MeshStandardMaterial({
      color: 0xFFD54F,
      emissive: new THREE.Color(0xFFAA00),
      emissiveIntensity: 1.5,
    });
    this._centralMesh = new THREE.Mesh(cGeo, cMat);
    this._centralMesh.userData.id = 'sandbox_central';
    this._group.add(this._centralMesh);
    this._meshes.push({ geo: cGeo, mat: cMat });

    // Orbiter
    const oGeo = new THREE.SphereGeometry(0.3, 16, 16);
    const oMat = new THREE.MeshStandardMaterial({ color: 0x4FC3F7, emissive: new THREE.Color(0x0088AA), emissiveIntensity: 0.5 });
    this._orbiterMesh = new THREE.Mesh(oGeo, oMat);
    this._orbiterMesh.userData.id = 'sandbox_orbiter';
    this._group.add(this._orbiterMesh);
    this._meshes.push({ geo: oGeo, mat: oMat });

    // Trail line
    const trailPositions = new Float32Array(TRAIL_LENGTH * 3);
    this._trailGeo = new THREE.BufferGeometry();
    this._trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    this._trailGeo.setDrawRange(0, 0);
    this._trailMat = new THREE.LineBasicMaterial({
      color: 0x4FC3F7,
      transparent: true,
      opacity: 0.5,
    });
    this._trailLine = new THREE.Line(this._trailGeo, this._trailMat);
    this._group.add(this._trailLine);
    this._meshes.push({ geo: this._trailGeo, mat: this._trailMat });

    // Velocity arrow
    this._velArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 0),
      3,
      0x00FF88
    );
    this._group.add(this._velArrow);

    // Force arrow
    this._forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(0, 0, 0),
      3,
      0xFF4444
    );
    this._group.add(this._forceArrow);
  }

  /**
   * Configure central body mass and orbiter initial conditions.
   * @param {number} mass_kg
   * @param {number} r_AU      — orbital distance in AU
   * @param {number} vFactor   — velocity as fraction of circular velocity (1.0 = circular)
   */
  configure(mass_kg, r_AU, vFactor) {
    this._centralMass_kg = mass_kg;
    const r_scene = r_AU * this._sceneAU;
    this._pos.set(r_scene, 0);
    // v_circular = sqrt(G * M / r)  (convert to scene units/s)
    const r_m   = r_AU * PHYSICS.AU;
    const v_circ_ms = Math.sqrt(PHYSICS.G * mass_kg / r_m);  // m/s
    // Convert m/s → scene units/s: 1 scene unit = 1 AU, 1 s real = 1 s
    const v_circ_scene = (v_circ_ms / PHYSICS.AU) * this._sceneAU;
    this._vel.set(0, v_circ_scene * vFactor);
    this._trail = [];
  }

  applyPreset(name) {
    const M = PHYSICS.M_SUN;
    switch (name) {
      case 'circular':
        this.configure(M, 10, 1.0);
        break;
      case 'elliptical':
        // High eccentricity: v at perihelion = v_circ × sqrt((1+e)/(1-e)), e≈0.9
        this.configure(M, 3, Math.sqrt(1.9 / 0.1));
        break;
      case 'hyperbolic':
        // v > escape velocity at r=5 AU: v_e = sqrt(2GM/r), factor = 1.1
        this.configure(M, 5, Math.sqrt(2) * 1.05);
        break;
      case 'roche':
        // Approach very close: 0.5 AU with suborbital speed
        this.configure(M, 0.5, 0.3);
        break;
    }
  }

  update(dt, timeWarp = 1) {
    const realDt = dt * timeWarp;
    if (realDt === 0) return;

    // Convert scene position to metres for physics
    const r_m = new THREE.Vector2(
      (this._pos.x / this._sceneAU) * PHYSICS.AU,
      (this._pos.y / this._sceneAU) * PHYSICS.AU
    );
    const v_ms = new THREE.Vector2(
      (this._vel.x / this._sceneAU) * PHYSICS.AU,
      (this._vel.y / this._sceneAU) * PHYSICS.AU
    );

    // Adaptive time-step Velocity Verlet
    let remaining = realDt;
    const MAX_STEPS = 200;
    let steps = 0;

    while (remaining > 1e-15 && steps < MAX_STEPS) {
      const r_len = r_m.length();
      if (r_len < 1e6) break; // collision / singularity

      // Adaptive dt: Δr/step < EPS × r
      const v_len  = v_ms.length();
      let   dt_sub = remaining;
      if (v_len > 0) {
        const dtMax = EPS_STEP * r_len / v_len;
        dt_sub = Math.min(dt_sub, dtMax);
      }
      dt_sub = Math.max(dt_sub, 1e-6);

      // a_n = -GM/|r|² × r̂
      const rr = r_len * r_len * r_len;
      const ax = -(PHYSICS.G * this._centralMass_kg / rr) * r_m.x;
      const ay = -(PHYSICS.G * this._centralMass_kg / rr) * r_m.y;

      // x_n+1 = x_n + v_n dt + 0.5 a_n dt²
      r_m.x += v_ms.x * dt_sub + 0.5 * ax * dt_sub * dt_sub;
      r_m.y += v_ms.y * dt_sub + 0.5 * ay * dt_sub * dt_sub;

      // a_n+1
      const r2 = r_m.length();
      const rr2 = r2 * r2 * r2;
      const ax2 = -(PHYSICS.G * this._centralMass_kg / rr2) * r_m.x;
      const ay2 = -(PHYSICS.G * this._centralMass_kg / rr2) * r_m.y;

      // v_n+1 = v_n + 0.5 (a_n + a_n+1) dt
      v_ms.x += 0.5 * (ax + ax2) * dt_sub;
      v_ms.y += 0.5 * (ay + ay2) * dt_sub;

      remaining -= dt_sub;
      steps++;
    }

    // Convert back to scene units
    this._pos.set(
      (r_m.x / PHYSICS.AU) * this._sceneAU,
      (r_m.y / PHYSICS.AU) * this._sceneAU
    );
    this._vel.set(
      (v_ms.x / PHYSICS.AU) * this._sceneAU,
      (v_ms.y / PHYSICS.AU) * this._sceneAU
    );

    // Update orbiter mesh position
    this._orbiterMesh.position.set(this._pos.x, 0, this._pos.y);

    // Trail
    this._trail.push(new THREE.Vector3(this._pos.x, 0, this._pos.y));
    if (this._trail.length > TRAIL_LENGTH) this._trail.shift();

    const posAttr = this._trailGeo.attributes.position;
    for (let i = 0; i < this._trail.length; i++) {
      posAttr.setXYZ(i, this._trail[i].x, this._trail[i].y, this._trail[i].z);
    }
    posAttr.needsUpdate = true;
    this._trailGeo.setDrawRange(0, this._trail.length);

    // Velocity / Force arrows
    const velDir   = new THREE.Vector3(this._vel.x, 0, this._vel.y).normalize();
    const forceDir = new THREE.Vector3(-this._pos.x, 0, -this._pos.y).normalize();
    const orbPos   = new THREE.Vector3(this._pos.x, 0, this._pos.y);

    this._velArrow.position.copy(orbPos);
    this._velArrow.setDirection(velDir.length() > 0 ? velDir : new THREE.Vector3(0,1,0));
    this._velArrow.setLength(Math.min(v_ms.length() / 1e4, 8));

    this._forceArrow.position.copy(orbPos);
    this._forceArrow.setDirection(forceDir);
    const F_N = PHYSICS.G * this._centralMass_kg * this._orbiterMass_kg / (r_m.lengthSq() || 1);
    this._forceArrow.setLength(Math.min(Math.log10(F_N + 1) * 1.5, 6));

    // Readout
    const v_ms_len = v_ms.length();
    const r_len_m  = r_m.length();
    const KE = 0.5 * this._orbiterMass_kg * v_ms_len * v_ms_len;
    const PE = -(PHYSICS.G * this._centralMass_kg * this._orbiterMass_kg) / r_len_m;

    this._onReadout({
      v:  v_ms_len,
      F:  F_N,
      KE: KE,
      PE: PE,
      E:  KE + PE,
      r:  r_len_m,
    });
  }

  dispose() {
    for (const { geo, mat } of this._meshes) {
      geo?.dispose();
      mat?.dispose();
    }
  }
}
