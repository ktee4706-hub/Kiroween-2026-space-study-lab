/**
 * src/modules/Galaxy.js
 * Procedural Milky Way galaxy particle system.
 * - 4 logarithmic spiral arms (~15,000 stars each)
 * - Galactic bulge (Plummer sphere, 10,000 stars)
 * - Dust lane opacity via pseudo-Perlin noise
 * - 12 globular clusters (400 stars each, Plummer sphere)
 * - Temperature-based star colors (IMF probability weights)
 * All geometry in galactic scene scale: 1 unit = 1000 ly, galaxy radius ≈ 50 units.
 */

import * as THREE from '../../vendor/three.module.min.js';
import { starVertexShader }   from '../shaders/starVertex.glsl.js';
import { starFragmentShader } from '../shaders/starFragment.glsl.js';

// Spiral arm parameters: [a, b, offset_angle_rad]
const ARMS = [
  { a: 3.0, b: 0.25, offset: 0.0           },
  { a: 3.0, b: 0.25, offset: Math.PI * 0.5 },
  { a: 3.0, b: 0.25, offset: Math.PI * 1.0 },
  { a: 3.0, b: 0.25, offset: Math.PI * 1.5 },
];
const ARM_STARS      = 14000;  // per arm
const BULGE_STARS    = 10000;
const CLUSTER_STARS  = 400;    // per globular cluster
const GALACTIC_SCALE = 1.0;    // units = 1000 ly

// Canonical globular cluster positions (galactic coords l,b → converted to scene XZ)
const CLUSTER_POSITIONS = [
  [305.9, -44.9, 15.0],  // 47 Tuc
  [309.1, 14.9,  17.0],  // Omega Cen
  [2.1,   -7.1,  8.0 ],  // NGC 6441
  [350.0, -9.0,  10.0],  // NGC 6388
  [45.0,  26.0,  12.0],
  [60.0,  -40.0, 18.0],
  [120.0, 15.0,  20.0],
  [200.0, 35.0,  22.0],
  [240.0, -20.0, 16.0],
  [280.0, 10.0,  14.0],
  [330.0, 30.0,  25.0],
  [170.0, -50.0, 30.0],
];

export class Galaxy {
  constructor() {
    this._group  = new THREE.Group();
    this._meshes = [];
    this._rng    = _seededRNG(42); // deterministic
    this._build();
  }

  get object3D() { return this._group; }

  _build() {
    this._buildArms();
    this._buildBulge();
    this._buildClusters();
    this._buildCentralGlow();
  }

  _buildArms() {
    const positions  = [];
    const colors     = [];
    const sizes      = [];
    const brightness = [];

    for (const arm of ARMS) {
      for (let i = 0; i < ARM_STARS; i++) {
        const theta = this._rng() * Math.PI * 4; // 0–4π sweep
        // Logarithmic spiral: r = a·e^(b·θ)
        const r     = arm.a * Math.exp(arm.b * theta);
        const phi   = theta + arm.offset;

        // Gaussian perpendicular scatter σ ≈ 0.08 of arm length
        const scatter = _gaussRNG(this._rng) * r * 0.08;
        const heightScatter = _gaussRNG(this._rng) * 0.5; // thin disk

        const x = (r + scatter * Math.cos(phi + Math.PI / 2)) * Math.cos(phi);
        const z = (r + scatter * Math.cos(phi + Math.PI / 2)) * Math.sin(phi);
        const y = heightScatter;

        // Dust lane darkening: pseudo-noise check between arms
        const angle_norm = (phi % (Math.PI * 2)) / (Math.PI * 2);
        const dust = _simplexLike(x * 0.3, z * 0.3);
        // Stars between arm peaks (dust lanes) are dimmer
        const inArm = Math.abs(Math.sin(phi * 4 * 0.5)) > 0.4;
        const dustFactor = inArm ? 1.0 : 0.3 + dust * 0.3;

        // Skip very faint dust-lane stars for performance
        if (dustFactor < 0.25 && this._rng() > 0.4) continue;

        // Clamp to galaxy radius
        if (r > 48) continue;

        positions.push(x, y, z);

        const col = _starColor(this._rng);
        colors.push(col.r, col.g, col.b);
        sizes.push(0.5 + this._rng() * 1.0);
        brightness.push(dustFactor * (0.5 + this._rng() * 0.5));
      }
    }

    this._addPointCloud(positions, colors, sizes, brightness);
  }

  _buildBulge() {
    const positions  = [];
    const colors     = [];
    const sizes      = [];
    const brightness = [];
    const a_plummer  = 2.0; // Plummer scale radius in scene units

    for (let i = 0; i < BULGE_STARS; i++) {
      // Plummer sphere sampling via rejection
      const pos = _plummerSample(this._rng, a_plummer, 6.0);
      positions.push(pos.x, pos.y * 0.4, pos.z); // squash vertically (disk)

      // Bulge stars tend to be older/redder (K/M types)
      const r = this._rng();
      let rc, gc, bc;
      if (r < 0.6) { rc = 1.0; gc = 0.65; bc = 0.35; }       // K giant
      else if (r < 0.85) { rc = 1.0; gc = 0.80; bc = 0.60; }  // G
      else { rc = 1.0; gc = 0.40; bc = 0.20; }                 // M

      colors.push(rc, gc, bc);
      sizes.push(0.6 + this._rng() * 1.2);
      brightness.push(0.5 + this._rng() * 0.5);
    }

    this._addPointCloud(positions, colors, sizes, brightness);
  }

  _buildClusters() {
    for (const [l_deg, b_deg, dist] of CLUSTER_POSITIONS) {
      const positions  = [];
      const colors     = [];
      const sizes      = [];
      const brightness = [];

      // Convert galactic coords to scene XZ (approximation)
      const l = l_deg * Math.PI / 180;
      const b = b_deg * Math.PI / 180;
      const cx = dist * Math.cos(b) * Math.cos(l);
      const cz = dist * Math.cos(b) * Math.sin(l);
      const cy = dist * Math.sin(b);

      for (let i = 0; i < CLUSTER_STARS; i++) {
        const p = _plummerSample(this._rng, 0.3, 1.5);
        positions.push(cx + p.x, cy + p.y, cz + p.z);
        colors.push(1.0, 0.95, 0.80); // old yellow/white stars
        sizes.push(0.4 + this._rng() * 0.6);
        brightness.push(0.6 + this._rng() * 0.4);
      }

      this._addPointCloud(positions, colors, sizes, brightness);
    }
  }

  _buildCentralGlow() {
    // Sgr A* core — small but bright enough to bloom without washing out the galaxy
    const geo = new THREE.SphereGeometry(0.5, 16, 16);
    const mat = new THREE.MeshStandardMaterial({
      color:             0xFFE0A0,
      emissive:          new THREE.Color(0xFFCC60),
      emissiveIntensity: 1.2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.id          = 'sgr_a';
    mesh.userData.catalogueId = 'sgr_a';
    this._group.add(mesh);
    this._meshes.push({ geo, mat });
  }

  _addPointCloud(positions, colors, sizes, brightness) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',   new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color',      new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('size',       new THREE.Float32BufferAttribute(sizes, 1));
    geo.setAttribute('brightness', new THREE.Float32BufferAttribute(brightness, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader:   starVertexShader,
      fragmentShader: starFragmentShader,
      transparent:    true,
      depthWrite:     false,
      blending:       THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    this._group.add(points);
    this._meshes.push({ geo, mat });
  }

  /** Landmark positions for clickable pins. */
  getLandmarkPosition(id) {
    const positions = {
      sgr_a:          new THREE.Vector3(0, 0, 0),
      orion_arm:      new THREE.Vector3(26, 0, 4),
      pillars_creation: new THREE.Vector3(14, 1.5, 6),
      crab_nebula:    new THREE.Vector3(16, -0.6, 2),
      andromeda:      new THREE.Vector3(-220, 20, -80),
    };
    return positions[id] ?? null;
  }

  update(_dt) { /* Static geometry — no per-frame update needed */ }

  dispose() {
    for (const { geo, mat } of this._meshes) {
      geo.dispose();
      mat.dispose();
    }
  }
}

// ─── Math helpers ──────────────────────────────────────────────────────────

/** Seeded pseudo-random generator (Mulberry32). */
function _seededRNG(seed) {
  let s = seed;
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller Gaussian. */
function _gaussRNG(rng) {
  const u = rng(), v = rng();
  return Math.sqrt(-2 * Math.log(u + 1e-10)) * Math.cos(2 * Math.PI * v);
}

/** Plummer sphere position sampling. */
function _plummerSample(rng, a, maxR) {
  for (let tries = 0; tries < 100; tries++) {
    const x = (rng() * 2 - 1) * maxR;
    const y = (rng() * 2 - 1) * maxR;
    const z = (rng() * 2 - 1) * maxR;
    const r2 = x * x + y * y + z * z;
    const accept = Math.pow(1 + r2 / (a * a), -2.5) * Math.pow(maxR * maxR, 2.5);
    if (rng() < accept) return { x, y, z };
  }
  return { x: 0, y: 0, z: 0 };
}

/** Simplified noise for dust lanes. */
function _simplexLike(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const h = (n) => { let v = Math.sin(n * 127.1 + iz * 311.7) * 43758.5; return v - Math.floor(v); };
  const a = h(ix), b = h(ix + 1);
  return a + (b - a) * fx * fx * (3 - 2 * fx);
}

/** Temperature-based star color IMF-weighted. */
function _starColor(rng) {
  const r = rng();
  if (r < 0.001) return { r: 0.6, g: 0.7, b: 1.0 };   // O (blue-white)
  if (r < 0.013) return { r: 0.7, g: 0.8, b: 1.0 };   // B
  if (r < 0.070) return { r: 0.9, g: 0.9, b: 1.0 };   // A (white)
  if (r < 0.130) return { r: 1.0, g: 1.0, b: 0.85 };  // F (yellow-white)
  if (r < 0.200) return { r: 1.0, g: 0.95, b: 0.70 }; // G (yellow)
  if (r < 0.400) return { r: 1.0, g: 0.80, b: 0.50 }; // K (orange)
  return { r: 1.0, g: 0.50, b: 0.30 };                 // M (red)
}
