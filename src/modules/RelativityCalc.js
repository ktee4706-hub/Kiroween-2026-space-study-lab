/**
 * src/modules/RelativityCalc.js
 * Pure stateless physics computation functions.
 * All inputs/outputs in SI units unless noted.
 * Import PHYSICS constants from core/constants.js — no bare literals.
 */

import {
  PHYSICS,
  schwarzschildRadius,
  escapeVelocity,
  surfaceGravity,
  meanDensity,
  orbitalPeriod,
  timeDilationFactor,
  gravitationalRedshift,
  einsteinRingRadius,
} from '../core/constants.js';

// Re-export convenience wrappers that accept catalogue objects
export {
  schwarzschildRadius,
  escapeVelocity,
  surfaceGravity,
  meanDensity,
  orbitalPeriod,
  timeDilationFactor,
  gravitationalRedshift,
  einsteinRingRadius,
};

/**
 * Compute all telemetry fields for a catalogue entry.
 * Returns a plain object ready for display.
 * @param {object} entry  — catalogue entry
 * @param {object} [opts] — optional overrides {centralMass_kg}
 */
export function computeTelemetry(entry, opts = {}) {
  const M  = entry.mass_kg;
  const r  = entry.radius_m;
  const a  = entry.orbital_sma_m;
  const M_central = opts.centralMass_kg ?? null;

  const r_s   = schwarzschildRadius(M);
  const v_e   = r > 0 ? escapeVelocity(M, r) : null;
  const g_s   = r > 0 ? surfaceGravity(M, r) : null;
  const rho   = r > 0 ? meanDensity(M, r) : null;
  const T_orb = (a > 0 && M_central) ? orbitalPeriod(M_central, a) : null;
  const T_orb_own = a > 0 ? orbitalPeriod(PHYSICS.M_SUN, a) : null; // solar context default

  return {
    name:              entry.name,
    classification:    entry.classification,
    ra:                _formatRA(entry.ra_h, entry.ra_m, entry.ra_s),
    dec:               _formatDec(entry.dec_deg, entry.dec_min, entry.dec_s),
    gal_coords:        `ℓ ${entry.gal_l.toFixed(2)}°, b ${entry.gal_b.toFixed(2)}°`,
    mass_solar:        (M / PHYSICS.M_SUN).toExponential(4),
    mass_kg:           M.toExponential(4),
    radius_km:         r > 0 ? (r / 1e3).toExponential(4) : '—',
    mean_density:      rho ? rho.toExponential(3) + ' kg/m³' : '—',
    surface_gravity:   g_s ? g_s.toFixed(2) + ' m/s²' : '—',
    escape_velocity:   v_e ? (v_e / 1e3).toFixed(2) + ' km/s' : '—',
    schwarzschild_r:   r_s.toExponential(4) + ' m',
    orbital_period:    T_orb  ? _formatPeriod(T_orb) :
                       T_orb_own && a > 0 ? _formatPeriod(T_orb_own) : '—',
    notes:             entry.notes,
  };
}

/**
 * Convert Three.js world position (galactic scale) to approximate RA/Dec.
 * @param {THREE.Vector3} pos — world position in scene units (1 unit = 1000 ly)
 * @returns {{ ra: string, dec: string, l: string, b: string }}
 */
export function worldToCoords(pos) {
  // Galactic north pole is +Y in our coordinate system
  const len = Math.sqrt(pos.x ** 2 + pos.y ** 2 + pos.z ** 2);
  if (len < 1e-10) return { ra: '—', dec: '—', l: '—', b: '—' };

  const nx = pos.x / len;
  const ny = pos.y / len;
  const nz = pos.z / len;

  // Galactic latitude b = arcsin(ny)
  const b_rad = Math.asin(ny);
  const b_deg = b_rad * (180 / Math.PI);

  // Galactic longitude l = atan2(nz, nx)
  let l_deg = Math.atan2(nz, nx) * (180 / Math.PI);
  if (l_deg < 0) l_deg += 360;

  // Approximate RA/Dec (not rigorous astrometry — just illustrative for clicks in space)
  const dec_rad = Math.asin(ny * 0.4479 + nz * 0.8940);
  const dec_deg = dec_rad * (180 / Math.PI);
  let ra_rad    = Math.atan2(nx * 0.4479 - ny * 0.8940, nz);
  let ra_h      = (ra_rad * (12 / Math.PI));
  if (ra_h < 0) ra_h += 24;

  return {
    ra:  _formatRA(Math.floor(ra_h), Math.floor((ra_h % 1) * 60), ((ra_h * 60) % 1) * 60),
    dec: b_deg.toFixed(2) + '°',
    l:   l_deg.toFixed(2) + '°',
    b:   b_deg.toFixed(2) + '°',
  };
}

// ─── Formatting helpers ────────────────────────────────────────────────────

function _formatRA(h, m, s) {
  return `${String(Math.abs(Math.floor(h))).padStart(2,'0')}ʰ ${String(Math.abs(Math.floor(m))).padStart(2,'0')}ᵐ ${Math.abs(s).toFixed(1).padStart(4,'0')}ˢ`;
}

function _formatDec(deg, min, sec) {
  const sign = deg < 0 ? '−' : '+';
  return `${sign}${String(Math.abs(Math.floor(deg))).padStart(2,'0')}° ${String(Math.abs(Math.floor(min))).padStart(2,'0')}′ ${Math.abs(sec).toFixed(1).padStart(4,'0')}″`;
}

function _formatPeriod(T_s) {
  if (T_s < PHYSICS.DAY_S) return (T_s / 3600).toFixed(2) + ' h';
  if (T_s < PHYSICS.YEAR_S) return (T_s / PHYSICS.DAY_S).toFixed(2) + ' d';
  return (T_s / PHYSICS.YEAR_S).toFixed(4) + ' yr';
}
