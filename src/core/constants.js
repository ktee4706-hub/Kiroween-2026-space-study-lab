/**
 * src/core/constants.js
 * Single source of truth for all physical and astronomical constants.
 * All values in SI units unless noted.
 * Import from here — never write bare physics literals anywhere else.
 */

export const PHYSICS = Object.freeze({
  // Fundamental constants
  G:        6.674e-11,    // m³ kg⁻¹ s⁻²  — Gravitational constant
  c:        2.998e8,      // m/s           — Speed of light
  h:        6.626e-34,    // J·s           — Planck constant
  k_B:      1.381e-23,    // J/K           — Boltzmann constant

  // Solar system
  M_SUN:    1.989e30,     // kg            — Solar mass
  R_SUN:    6.957e8,      // m             — Solar radius
  L_SUN:    3.828e26,     // W             — Solar luminosity
  AU:       1.496e11,     // m             — Astronomical unit
  LY:       9.461e15,     // m             — Light year
  PC:       3.086e16,     // m             — Parsec

  // Earth
  M_EARTH:  5.972e24,     // kg
  R_EARTH:  6.371e6,      // m
  G_STD:    9.807,        // m/s²          — Standard surface gravity

  // Time
  YEAR_S:   3.156e7,      // s             — Julian year
  DAY_S:    86400,        // s             — Day in seconds

  // Useful display scale (not physics)
  AU_SCENE: 10.0,         // Three.js units per AU at STELLAR scale
  LY_SCENE: 1.0,          // Three.js units per 1000 ly at GALACTIC scale
});

/** Schwarzschild radius: r_s = 2GM/c² */
export function schwarzschildRadius(mass_kg) {
  return (2 * PHYSICS.G * mass_kg) / (PHYSICS.c * PHYSICS.c);
}

/** Escape velocity: v_e = sqrt(2GM/r) */
export function escapeVelocity(mass_kg, radius_m) {
  return Math.sqrt((2 * PHYSICS.G * mass_kg) / radius_m);
}

/** Surface gravity: g = GM/r² */
export function surfaceGravity(mass_kg, radius_m) {
  return (PHYSICS.G * mass_kg) / (radius_m * radius_m);
}

/** Mean density: ρ = M / (4/3 π r³) */
export function meanDensity(mass_kg, radius_m) {
  return mass_kg / ((4 / 3) * Math.PI * radius_m ** 3);
}

/** Orbital period (Kepler III): T = 2π sqrt(a³ / GM) */
export function orbitalPeriod(central_mass_kg, sma_m) {
  return 2 * Math.PI * Math.sqrt((sma_m ** 3) / (PHYSICS.G * central_mass_kg));
}

/** Gravitational time dilation factor (Schwarzschild): sqrt(1 - r_s/r) */
export function timeDilationFactor(r_m, mass_kg) {
  const rs = schwarzschildRadius(mass_kg);
  if (r_m <= rs) return 0;
  return Math.sqrt(1 - rs / r_m);
}

/** Gravitational redshift: z = 1/sqrt(1 - r_s/r) - 1 */
export function gravitationalRedshift(r_m, mass_kg) {
  const factor = timeDilationFactor(r_m, mass_kg);
  if (factor === 0) return Infinity;
  return 1 / factor - 1;
}

/** Einstein ring radius (angular): θ_E = sqrt(4GM/c² * D_LS/(D_L*D_S)) */
export function einsteinRingRadius(mass_kg, D_L_m, D_S_m) {
  const D_LS = D_S_m - D_L_m;
  return Math.sqrt((4 * PHYSICS.G * mass_kg * D_LS) / (PHYSICS.c ** 2 * D_L_m * D_S_m));
}
