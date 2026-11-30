/**
 * src/modules/BlackHole.js
 * Renders black holes: event horizon, photon sphere, relativistic accretion disk,
 * and an approximated gravitational lensing overlay.
 * Selectable objects: Sgr A*, TON 618, custom mass.
 */

import * as THREE from '../../vendor/three.module.min.js';
import { PHYSICS, schwarzschildRadius } from '../core/constants.js';
import { CATALOGUE_MAP } from '../data/catalogue.js';
import { accretionVertexShader }   from '../shaders/accretionVertex.glsl.js';
import { accretionFragmentShader } from '../shaders/accretionFragment.glsl.js';

// Scene units: 1 unit = 1 Schwarzschild radius of the active object
const SCENE_RS = 1.0;  // event horizon radius in scene units
const DISK_INNER_RS  = 3.0;  // ISCO ≈ 3 r_s for Schwarzschild BH
const DISK_OUTER_RS  = 12.0;
const PHOTON_RING_RS = 1.5;

export class BlackHole {
  /**
   * @param {'sgr_a'|'ton618'|'custom'} objectId
   * @param {number} [customMass_kg] — used only when objectId === 'custom'
   */
  constructor(objectId = 'sgr_a', customMass_kg = null) {
    this._group    = new THREE.Group();
    this._meshes   = [];
    this._uniforms = null;
    this._time     = 0;
    this.setObject(objectId, customMass_kg);
  }

  get object3D() { return this._group; }

  /** Switch the displayed object (disposes old geometry first). */
  setObject(objectId, customMass_kg = null) {
    this._dispose();

    if (objectId === 'custom' && customMass_kg != null) {
      this._mass = customMass_kg;
      this._name = 'Custom Black Hole';
    } else {
      const entry = CATALOGUE_MAP.get(objectId);
      this._mass  = entry?.mass_kg ?? (4.154e6 * PHYSICS.M_SUN);
      this._name  = entry?.name ?? 'Black Hole';
    }
    this._rs = schwarzschildRadius(this._mass);
    this._build();
  }

  _build() {
    // ── Event horizon (pure black sphere) ──────────────────────────────
    const horizonGeo = new THREE.SphereGeometry(SCENE_RS, 32, 32);
    const horizonMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const horizon    = new THREE.Mesh(horizonGeo, horizonMat);
    horizon.userData.id = 'blackhole_horizon';
    this._group.add(horizon);
    this._meshes.push({ geo: horizonGeo, mat: horizonMat });

    // ── Photon sphere (animated wireframe ring at 1.5 r_s) ─────────────
    const photonGeo = new THREE.TorusGeometry(PHOTON_RING_RS, 0.04, 8, 64);
    const photonMat = new THREE.MeshBasicMaterial({
      color: 0x00BFFF,
      wireframe: false,
      transparent: true,
      opacity: 0.6,
    });
    const photonRing = new THREE.Mesh(photonGeo, photonMat);
    photonRing.rotation.x = Math.PI / 2;
    this._group.add(photonRing);
    this._photonRing = photonRing;
    this._meshes.push({ geo: photonGeo, mat: photonMat });

    // ── Accretion disk (custom shader) ──────────────────────────────────
    // RingGeometry with 128 radial segments for smooth shader interpolation
    const diskGeo = new THREE.RingGeometry(DISK_INNER_RS, DISK_OUTER_RS, 128, 8);
    this._uniforms = {
      uTime:        { value: 0 },
      uInnerRadius: { value: DISK_INNER_RS },
      uOuterRadius: { value: DISK_OUTER_RS },
    };
    const diskMat = new THREE.ShaderMaterial({
      vertexShader:   accretionVertexShader,
      fragmentShader: accretionFragmentShader,
      uniforms:       this._uniforms,
      side:           THREE.DoubleSide,
      transparent:    true,
      blending:       THREE.AdditiveBlending,
      depthWrite:     false,
    });
    const disk = new THREE.Mesh(diskGeo, diskMat);
    disk.rotation.x = Math.PI / 2;
    this._group.add(disk);
    this._meshes.push({ geo: diskGeo, mat: diskMat });

    // ── Outer glow halo ──────────────────────────────────────────────────
    const haloGeo = new THREE.SphereGeometry(SCENE_RS * 2.5, 16, 16);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x1A0A00,
      transparent: true,
      opacity: 0.3,
      side: THREE.BackSide,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    this._group.add(halo);
    this._meshes.push({ geo: haloGeo, mat: haloMat });

    // ── Lensing rings (decorative — simulated with thin tori) ───────────
    const lensDistances = [2.0, 2.5, 3.5];
    for (const d of lensDistances) {
      const lGeo = new THREE.TorusGeometry(d, 0.012, 6, 128);
      const lMat = new THREE.MeshBasicMaterial({
        color: 0x88CCFF,
        transparent: true,
        opacity: Math.max(0.08, 0.3 / d),
      });
      const lMesh = new THREE.Mesh(lGeo, lMat);
      lMesh.rotation.x = Math.PI / 2;
      this._group.add(lMesh);
      this._meshes.push({ geo: lGeo, mat: lMat });
    }
  }

  update(dt, timeWarp = 1) {
    this._time += dt * timeWarp * 0.5;
    if (this._uniforms) {
      this._uniforms.uTime.value = this._time;
    }
    if (this._photonRing) {
      this._photonRing.rotation.z += dt * timeWarp * 0.05;
    }
  }

  get mass_kg() { return this._mass; }
  get name()    { return this._name; }

  _dispose() {
    for (const { geo, mat } of this._meshes) {
      geo?.dispose();
      mat?.dispose();
    }
    this._meshes = [];
    while (this._group.children.length) {
      this._group.remove(this._group.children[0]);
    }
  }

  dispose() { this._dispose(); }
}
