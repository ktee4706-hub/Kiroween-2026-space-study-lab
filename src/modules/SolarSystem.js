/**
 * src/modules/SolarSystem.js
 * Solar System and TRAPPIST-1 renderer.
 *
 * Key design decisions for visibility:
 *  - Planet visual radii are deliberately exaggerated (would be sub-pixel at real scale).
 *  - Each body has a transparent click-target sphere 1.5× the visual radius so thin
 *    objects like Mercury are still easy to click/tap.
 *  - Orbit lines are drawn at 30% opacity cyan with dashes so they're visible but subtle.
 *  - emissiveIntensity kept low (0 for planets, 0.6 for stars) so bloom doesn't blow out.
 */

import * as THREE from '../../vendor/three.module.min.js';
import { PHYSICS } from '../core/constants.js';
import { CATALOGUE_MAP } from '../data/catalogue.js';

// Scene units per AU — defined in PHYSICS
const AU = PHYSICS.AU_SCENE;   // 10 scene units = 1 AU

// Minimum clickable radius so small planets are always hittable
const MIN_HIT_R = 0.4;

// Visual radii in scene units (intentionally larger than physical)
const VISUAL_RADII = {
  sun:      2.4,
  trappist1:1.4,
  mercury:  0.22,
  venus:    0.34,
  earth:    0.36,
  mars:     0.28,
  jupiter:  0.80,
  saturn:   0.72,
  uranus:   0.56,
  neptune:  0.54,
  moon:     0.14,
  // TRAPPIST-1 planets
  trappist1b: 0.22,
  trappist1e: 0.24,
};

export class SolarSystem {
  /** @param {'solar'|'trappist'} system */
  constructor(system = 'solar') {
    this._system = system;
    this._group  = new THREE.Group();
    this._bodies = [];   // body descriptor objects
    this._meshes = [];   // {geo, mat, tex?} for disposal
    this._time   = 0;
    this._build();
  }

  get object3D() { return this._group; }

  _build() {
    const ids = this._system === 'solar'
      ? ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']
      : ['trappist1', 'trappist1b', 'trappist1e'];

    // Central body mass for Kepler period
    const centralEntry = CATALOGUE_MAP.get(this._system === 'solar' ? 'sun' : 'trappist1');
    const centralMass  = centralEntry?.mass_kg ?? PHYSICS.M_SUN;

    for (const id of ids) {
      const entry = CATALOGUE_MAP.get(id);
      if (!entry) continue;

      // Convert real semi-major axis → scene units
      const sma_scene = entry.orbital_sma_m > 0
        ? (entry.orbital_sma_m / PHYSICS.AU) * AU
        : 0;

      // Build visible body
      const visualR = VISUAL_RADII[id] ?? 0.3;
      const mesh    = this._makePlanetMesh(entry, visualR);

      // Place at orbit start (position is updated every frame for orbiting bodies)
      if (sma_scene > 0) mesh.position.set(sma_scene, 0, 0);
      this._group.add(mesh);

      // Invisible click-target sphere (larger than visual mesh)
      const hitR   = Math.max(visualR * 1.5, MIN_HIT_R);
      const hitGeo = new THREE.SphereGeometry(hitR, 8, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.FrontSide });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData.catalogueId = id;
      hitMesh.userData.id          = id;
      mesh.add(hitMesh);  // child of body — moves with it
      this._meshes.push({ geo: hitGeo, mat: hitMat });

      // Orbit ellipse line
      if (sma_scene > 0) {
        const orbitLine = this._makeOrbitLine(
          sma_scene, entry.orbital_e ?? 0, entry.orbital_i_deg ?? 0
        );
        this._group.add(orbitLine);
      }

      // Orbital period (Kepler III)
      const period_s = sma_scene > 0
        ? 2 * Math.PI * Math.sqrt((entry.orbital_sma_m ** 3) / (PHYSICS.G * centralMass))
        : 0;

      this._bodies.push({
        id,
        mesh,
        entry,
        sma_scene,
        e:        entry.orbital_e ?? 0,
        i:        (entry.orbital_i_deg ?? 0) * Math.PI / 180,
        period_s,
        M0:       (entry.orbital_M0_deg ?? 0) * Math.PI / 180,
      });

      // Saturn rings (child of Saturn mesh)
      if (id === 'saturn') {
        mesh.add(this._makeSaturnRings(visualR));
      }
    }

    // Earth's Moon — child of Earth mesh
    if (this._system === 'solar') {
      const earthBody = this._bodies.find(b => b.id === 'earth');
      if (earthBody) {
        const moonEntry = CATALOGUE_MAP.get('moon');
        if (moonEntry) {
          const moonVisR  = VISUAL_RADII.moon;
          const moonMesh  = this._makePlanetMesh(moonEntry, moonVisR);
          const moonOrbit = 0.9;   // scene units offset from Earth
          moonMesh.position.set(moonOrbit, 0, 0);
          earthBody.mesh.add(moonMesh);
          this._bodies.push({
            id: 'moon',
            mesh: moonMesh,
            entry: moonEntry,
            sma_scene: moonOrbit,
            e: 0.0549,
            i: 0.0898,
            period_s: 27.32 * PHYSICS.DAY_S,
            M0: 0,
            parentBody: earthBody,
          });
          // Moon hit target
          const mHitGeo = new THREE.SphereGeometry(Math.max(moonVisR * 1.5, MIN_HIT_R), 8, 8);
          const mHitMat = new THREE.MeshBasicMaterial({ visible: false });
          const mHit    = new THREE.Mesh(mHitGeo, mHitMat);
          mHit.userData.catalogueId = 'moon';
          mHit.userData.id          = 'moon';
          moonMesh.add(mHit);
          this._meshes.push({ geo: mHitGeo, mat: mHitMat });
        }
      }
    }
  }

  // ── Mesh factories ────────────────────────────────────────────────────────

  _makePlanetMesh(entry, visualR) {
    const geo = new THREE.SphereGeometry(visualR, 40, 40);
    const tex = _makePlanetTexture(entry);
    const isStar = (entry.id === 'sun' || entry.id === 'trappist1');

    const mat = new THREE.MeshStandardMaterial({
      map:               tex,
      roughness:         isStar ? 1.0 : 0.82,
      metalness:         0.0,
      emissive:          isStar ? new THREE.Color(entry.color) : new THREE.Color(0x000000),
      emissiveIntensity: isStar ? 0.6 : 0.0,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.id          = entry.id;
    mesh.userData.catalogueId = entry.id;
    mesh.castShadow    = !isStar;
    mesh.receiveShadow = true;

    this._meshes.push({ geo, mat, tex });
    return mesh;
  }

  _makeOrbitLine(sma, e, i_deg) {
    // EllipseCurve lies in XY plane; we rotate to XZ plane afterward
    const b     = sma * Math.sqrt(Math.max(0, 1 - e * e));
    const curve = new THREE.EllipseCurve(-sma * e, 0, sma, b, 0, Math.PI * 2, false, 0);
    const pts   = curve.getPoints(192).map(p => new THREE.Vector3(p.x, 0, p.y));
    const geo   = new THREE.BufferGeometry().setFromPoints(pts);
    const mat   = new THREE.LineBasicMaterial({
      color:       0x4FC3F7,
      transparent: true,
      opacity:     0.22,
    });
    const line = new THREE.Line(geo, mat);
    // Apply orbital inclination as a tilt around X
    line.rotation.x = (i_deg * Math.PI / 180);
    this._meshes.push({ geo, mat });
    return line;
  }

  _makeSaturnRings(planetR) {
    const inner = planetR * 1.28;
    const outer = planetR * 2.35;
    const geo   = new THREE.RingGeometry(inner, outer, 80, 4);

    // Build a radial opacity gradient via canvas texture
    const size = 256;
    const c    = document.createElement('canvas');
    c.width = size; c.height = 2;
    const ctx  = c.getContext('2d');
    const grd  = ctx.createLinearGradient(0, 0, size, 0);
    grd.addColorStop(0.00, 'rgba(170,140,90,0.0)');
    grd.addColorStop(0.08, 'rgba(200,170,110,0.9)');
    grd.addColorStop(0.35, 'rgba(210,185,130,0.75)');
    grd.addColorStop(0.65, 'rgba(185,160,110,0.65)');
    grd.addColorStop(0.85, 'rgba(160,140,90,0.45)');
    grd.addColorStop(1.00, 'rgba(140,120,80,0.0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, size, 2);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;

    const mat = new THREE.MeshBasicMaterial({
      map:         tex,
      side:        THREE.DoubleSide,
      transparent: true,
      opacity:     1.0,
      depthWrite:  false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2.4;  // ring plane tilt
    this._meshes.push({ geo, mat, tex });
    return mesh;
  }

  // ── Update ────────────────────────────────────────────────────────────────

  /** @param {number} dt realtime seconds  @param {number} timeWarp multiplier */
  update(dt, timeWarp = 1) {
    const elapsed = dt * timeWarp;
    this._time += elapsed;

    for (const body of this._bodies) {
      if (body.period_s <= 0) continue;

      if (body.parentBody) {
        // Moon: orbit relative to Earth — simple circular approximation
        const angle = (this._time / body.period_s) * Math.PI * 2 + body.M0;
        body.mesh.position.set(
          body.sma_scene * Math.cos(angle),
          0,
          body.sma_scene * Math.sin(angle)
        );
      } else {
        // Planets: Kepler orbit
        const n  = (2 * Math.PI) / body.period_s;
        const M  = body.M0 + n * this._time;
        const E  = _solveKepler(M, body.e);
        const nu = 2 * Math.atan2(
          Math.sqrt(1 + body.e) * Math.sin(E / 2),
          Math.sqrt(1 - body.e) * Math.cos(E / 2)
        );
        const r = body.sma_scene * (1 - body.e * Math.cos(E));

        body.mesh.position.set(
          r * Math.cos(nu),
          r * Math.sin(nu) * Math.sin(body.i),
          r * Math.sin(nu) * Math.cos(body.i)
        );
      }

      // Axial spin — each planet rotates at a characteristic visual rate
      body.mesh.rotation.y += elapsed * _spinRate(body.id);
    }
  }

  dispose() {
    for (const { geo, mat, tex } of this._meshes) {
      geo?.dispose();
      mat?.dispose();
      tex?.dispose();
    }
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Solve Kepler's equation M = E − e sinE via Newton-Raphson (10 iterations). */
function _solveKepler(M, e) {
  let E = M;
  for (let i = 0; i < 10; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-9) break;
  }
  return E;
}

/** Visual axial rotation speed (rad/s) — not physically accurate, just looks good. */
function _spinRate(id) {
  const rates = {
    sun: 0.04, trappist1: 0.06,
    mercury: 0.008, venus: 0.003,
    earth: 0.5, mars: 0.48,
    jupiter: 1.4, saturn: 1.2,
    uranus: 0.9, neptune: 1.0,
    moon: 0.02,
    trappist1b: 0.3, trappist1e: 0.2,
  };
  return rates[id] ?? 0.3;
}

/** Create a procedural canvas texture for each planet type. */
function _makePlanetTexture(entry) {
  const size = 512;
  const c    = document.createElement('canvas');
  c.width = c.height = size;
  const ctx  = c.getContext('2d');
  const id   = entry.id;

  if (id === 'sun') {
    _drawSun(ctx, size);
  } else if (id === 'trappist1') {
    _drawStar(ctx, size, '#FF6020', '#CC2800');
  } else if (id === 'mercury') {
    _drawRocky(ctx, size, '#9E9E9E', '#757575', 50);
  } else if (id === 'venus') {
    _drawVenus(ctx, size);
  } else if (id === 'earth') {
    _drawEarth(ctx, size);
  } else if (id === 'moon') {
    _drawRocky(ctx, size, '#BDBDBD', '#9E9E9E', 35);
  } else if (id === 'mars') {
    _drawMars(ctx, size);
  } else if (id === 'jupiter') {
    _drawJupiter(ctx, size);
  } else if (id === 'saturn') {
    _drawSaturn(ctx, size);
  } else if (id === 'uranus') {
    _drawIceGiant(ctx, size, '#7DE8E8', '#5CBEBE');
  } else if (id === 'neptune') {
    _drawIceGiant(ctx, size, '#3F51B5', '#283593');
  } else if (id === 'trappist1b') {
    _drawRocky(ctx, size, '#FF5733', '#CC2200', 40);
  } else if (id === 'trappist1e') {
    _drawEarth(ctx, size, true);  // slightly alien tint
  } else {
    _drawRocky(ctx, size, '#808080', '#505050', 30);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// ── Individual planet painters ────────────────────────────────────────────

function _drawSun(ctx, s) {
  const grd = ctx.createRadialGradient(s*0.5, s*0.5, s*0.05, s*0.5, s*0.5, s*0.5);
  grd.addColorStop(0.0,  '#FFFDE0');
  grd.addColorStop(0.3,  '#FFE066');
  grd.addColorStop(0.65, '#FF9500');
  grd.addColorStop(1.0,  '#CC4400');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, s, s);
  // Convection cells
  for (let i = 0; i < 80; i++) {
    const x = Math.random() * s, y = Math.random() * s;
    const r = 4 + Math.random() * 22;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    const a = 0.05 + Math.random() * 0.14;
    ctx.strokeStyle = `rgba(255,220,80,${a})`;
    ctx.lineWidth   = 1.5;
    ctx.stroke();
  }
}

function _drawStar(ctx, s, inner, outer) {
  const grd = ctx.createRadialGradient(s*0.5, s*0.5, s*0.05, s*0.5, s*0.5, s*0.5);
  grd.addColorStop(0, '#FFFFFF');
  grd.addColorStop(0.3, inner);
  grd.addColorStop(1,   outer);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, s, s);
}

function _drawRocky(ctx, s, light, dark, craterCount) {
  const grd = ctx.createRadialGradient(s*0.4, s*0.4, 0, s*0.5, s*0.5, s*0.6);
  grd.addColorStop(0, light);
  grd.addColorStop(1, dark);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < craterCount; i++) {
    const x = Math.random() * s, y = Math.random() * s;
    const r = 3 + Math.random() * 18;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0,0,0,${0.15 + Math.random() * 0.3})`;
    ctx.fill();
    ctx.beginPath(); ctx.arc(x - r*0.2, y - r*0.2, r * 0.85, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,0.1)`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function _drawVenus(ctx, s) {
  const grd = ctx.createLinearGradient(0, 0, s, s);
  grd.addColorStop(0, '#F5E8A0');
  grd.addColorStop(0.4, '#E8C97A');
  grd.addColorStop(1, '#C8A050');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, s, s);
  // Swirling cloud bands
  for (let i = 0; i < 12; i++) {
    const y = (i / 12) * s;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x < s; x += 8) {
      ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 8);
    }
    ctx.strokeStyle = `rgba(200,160,60,${0.1 + (i % 3) * 0.05})`;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

function _drawEarth(ctx, s, alien = false) {
  // Ocean base
  ctx.fillStyle = alien ? '#1A3A6A' : '#1565C0';
  ctx.fillRect(0, 0, s, s);
  // Continents
  const landColor = alien ? 'rgba(60,120,80,' : 'rgba(34,139,34,';
  const continents = [
    [80, 120, 110, 70], [260, 90, 90, 130], [340, 220, 100, 80],
    [60, 300, 130, 90], [280, 310, 80, 60], [150, 180, 70, 50],
  ];
  for (const [x, y, rx, ry] of continents) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random(), 0, Math.PI * 2);
    ctx.fillStyle = landColor + (0.75 + Math.random() * 0.25) + ')';
    ctx.fill();
  }
  // Ice caps
  ctx.fillStyle = 'rgba(220,240,255,0.80)';
  ctx.fillRect(0, 0, s, 28);
  ctx.fillRect(0, s - 28, s, 28);
  // Atmosphere haze at equator
  const atm = ctx.createLinearGradient(0, s*0.42, 0, s*0.58);
  atm.addColorStop(0, 'rgba(100,180,255,0)');
  atm.addColorStop(0.5, 'rgba(100,180,255,0.07)');
  atm.addColorStop(1, 'rgba(100,180,255,0)');
  ctx.fillStyle = atm;
  ctx.fillRect(0, 0, s, s);
}

function _drawMars(ctx, s) {
  const grd = ctx.createRadialGradient(s*0.4, s*0.4, 0, s*0.5, s*0.5, s*0.6);
  grd.addColorStop(0, '#E8755A');
  grd.addColorStop(0.5, '#C0392B');
  grd.addColorStop(1, '#8B2500');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, s, s);
  // Polar cap
  ctx.fillStyle = 'rgba(230,240,255,0.70)';
  ctx.beginPath();
  ctx.ellipse(s*0.5, 24, s*0.28, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Valles Marineris
  ctx.strokeStyle = 'rgba(60,20,10,0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(s*0.2, s*0.5); ctx.lineTo(s*0.8, s*0.52);
  ctx.stroke();
  // Craters
  _drawRocky(ctx, s, 'transparent', 'transparent', 20);
}

function _drawJupiter(ctx, s) {
  const bands = [
    ['#C4A265',28], ['#A07040',20], ['#D4B87A',24], ['#8B5E3C',16],
    ['#C49A60',28], ['#9A6830',20], ['#D8C07A',16], ['#B08040',20],
    ['#C4A265',24], ['#A07040',18], ['#D4B87A',22], ['#8B5E3C',16],
    ['#C4A265',26], ['#A07040',20],
  ];
  let y = 0;
  for (const [color, h] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, s, h);
    y += h;
    if (y > s) break;
  }
  // Great Red Spot
  ctx.beginPath();
  ctx.ellipse(s*0.38, s*0.60, 48, 30, -0.1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(170,55,30,0.85)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s*0.38, s*0.60, 38, 22, -0.1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(200,80,45,0.6)';
  ctx.fill();
}

function _drawSaturn(ctx, s) {
  const bands = [
    ['#F0E0B0',32], ['#E8D09A',24], ['#D4BA80',28], ['#C8AA68',20],
    ['#DEC890',24], ['#C8B078',20], ['#E0D09A',28], ['#CAAA70',20],
    ['#D8C080',24], ['#C4A860',20],
  ];
  let y = 0;
  for (const [color, h] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, s, h);
    y += h;
    if (y > s) break;
  }
}

function _drawIceGiant(ctx, s, top, bottom) {
  const grd = ctx.createLinearGradient(0, 0, s*0.3, s);
  grd.addColorStop(0, top);
  grd.addColorStop(1, bottom);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, s, s);
  // Subtle banding
  for (let i = 0; i < 8; i++) {
    const y = (i / 8) * s;
    ctx.fillStyle = `rgba(255,255,255,${0.02 + (i % 2) * 0.03})`;
    ctx.fillRect(0, y, s, s / 16);
  }
}
