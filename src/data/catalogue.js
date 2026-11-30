/**
 * src/data/catalogue.js
 * Embedded astronomical catalogue for ORION-NEXUS.
 * Sources: NASA/JPL Horizons, IAU 2015, EHT 2019, Gillon et al. 2017.
 * All numerical values in SI units unless noted.
 */

import { PHYSICS } from '../core/constants.js';

const { M_SUN, R_SUN, AU, LY } = PHYSICS;

export const CATALOGUE = Object.freeze([

  // ─── SOLAR SYSTEM ────────────────────────────────────────────────────────

  {
    id: 'sun',
    name: 'The Sun',
    classification: 'G-type Main Sequence Star',
    scene: 'solar',
    landmark: true,
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: M_SUN,
    radius_m: R_SUN,
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0xFFF5C0,
    texture_type: 'star',
    notes: "The Sun is a middle-aged G2V main-sequence star located ~26,000 light-years from the Milky Way's centre. It converts ~600 million tonnes of hydrogen into helium every second via nuclear fusion, radiating 3.83×10²⁶ watts. Its powerful magnetic field drives the solar wind, a stream of charged particles that fills the heliosphere and shapes space weather throughout the Solar System."
  },

  {
    id: 'mercury',
    name: 'Mercury',
    classification: 'Terrestrial Planet',
    scene: 'solar',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 3.301e23,
    radius_m: 2.440e6,
    orbital_sma_m: 0.387 * AU,
    orbital_e: 0.2056,
    orbital_i_deg: 7.00,
    orbital_omega_deg: 29.12,
    orbital_Omega_deg: 48.33,
    orbital_M0_deg: 174.79,
    color: 0x9E9E9E,
    texture_type: 'rocky',
    notes: "Mercury is the innermost and smallest planet of the Solar System, with no substantial atmosphere to retain heat — surface temperatures swing from −180 °C at night to 430 °C by day. Its orbital eccentricity of 0.206 is the highest among the planets, and the precession of its perihelion (43 arcseconds per century beyond Newtonian predictions) provided one of the first confirmations of Einstein's general relativity. The planet has a surprisingly large iron core comprising ~83% of its radius."
  },

  {
    id: 'venus',
    name: 'Venus',
    classification: 'Terrestrial Planet',
    scene: 'solar',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 4.867e24,
    radius_m: 6.052e6,
    orbital_sma_m: 0.723 * AU,
    orbital_e: 0.0068,
    orbital_i_deg: 3.39,
    orbital_omega_deg: 54.88,
    orbital_Omega_deg: 76.68,
    orbital_M0_deg: 50.44,
    color: 0xE8C97A,
    texture_type: 'rocky',
    notes: "Venus is the brightest natural object in Earth's sky after the Sun and Moon, yet its surface is a hellscape at 465 °C due to a runaway greenhouse effect. Its dense CO₂ atmosphere exerts 92 times Earth's surface pressure — equivalent to 900 metres underwater. Uniquely, Venus rotates retrograde (east to west) so slowly that a Venusian day is longer than its year, and the Sun would appear to rise in the west."
  },

  {
    id: 'earth',
    name: 'Earth',
    classification: 'Terrestrial Planet',
    scene: 'solar',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 5.972e24,
    radius_m: 6.371e6,
    orbital_sma_m: 1.000 * AU,
    orbital_e: 0.0167,
    orbital_i_deg: 0.00,
    orbital_omega_deg: 102.94,
    orbital_Omega_deg: -11.26,
    orbital_M0_deg: 100.46,
    color: 0x2E86C1,
    texture_type: 'earth',
    notes: "Earth is the only known world to harbour life — a distinction attributable to liquid water on its surface, a protective magnetosphere, and an oxygen-rich atmosphere maintained by photosynthesis. Plate tectonics continuously recycles the crust, regulating long-term atmospheric CO₂ via the carbonate-silicate cycle. Earth's large Moon stabilises the axial tilt to within ~±2.4° over millions of years, moderating climate swings that might otherwise challenge complex life."
  },

  {
    id: 'moon',
    name: 'The Moon',
    classification: 'Natural Satellite',
    scene: 'solar',
    parent: 'earth',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 7.342e22,
    radius_m: 1.737e6,
    orbital_sma_m: 3.844e8,
    orbital_e: 0.0549,
    orbital_i_deg: 5.14,
    orbital_omega_deg: 0,
    orbital_Omega_deg: 0,
    orbital_M0_deg: 0,
    color: 0xBDBDBD,
    texture_type: 'rocky',
    notes: "Earth's Moon is unusually large relative to its host planet — about 1/81 of Earth's mass — suggesting formation via a giant impact (the Theia hypothesis) ~4.5 billion years ago. Tidal locking means the same hemisphere always faces Earth. The Moon recedes from Earth at ~3.8 cm/year due to tidal dissipation, and its gravitational influence stabilises Earth's axial tilt and drives the ocean tides."
  },

  {
    id: 'mars',
    name: 'Mars',
    classification: 'Terrestrial Planet',
    scene: 'solar',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 6.390e23,
    radius_m: 3.390e6,
    orbital_sma_m: 1.524 * AU,
    orbital_e: 0.0935,
    orbital_i_deg: 1.85,
    orbital_omega_deg: 286.50,
    orbital_Omega_deg: 49.56,
    orbital_M0_deg: 355.45,
    color: 0xC0392B,
    texture_type: 'rocky',
    notes: "Mars harbours Olympus Mons, the tallest volcano in the Solar System at ~22 km — nearly three times Everest's height — and Valles Marineris, a canyon system stretching ~4,000 km across. Its thin CO₂ atmosphere is only 0.6% of Earth's surface pressure. Evidence of ancient riverbeds and polar ice caps of water ice suggests Mars once had a warmer, wetter past, making it the primary target in the search for past microbial life beyond Earth."
  },

  {
    id: 'jupiter',
    name: 'Jupiter',
    classification: 'Gas Giant',
    scene: 'solar',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 1.898e27,
    radius_m: 7.149e7,
    orbital_sma_m: 5.203 * AU,
    orbital_e: 0.0489,
    orbital_i_deg: 1.30,
    orbital_omega_deg: 273.87,
    orbital_Omega_deg: 100.46,
    orbital_M0_deg: 34.40,
    color: 0xC4A265,
    texture_type: 'gas_giant',
    notes: "Jupiter is by far the most massive planet in the Solar System — 2.5 times heavier than all other planets combined. Its Great Red Spot is a persistent anticyclonic storm larger than Earth that has raged for at least 350 years. Jupiter's strong gravitational influence sculpts the asteroid belt and deflects many comets that might otherwise strike the inner Solar System, acting as a partial 'shield' for terrestrial planets. Its moon Europa is considered one of the most promising candidates for extraterrestrial life due to its subsurface ocean."
  },

  {
    id: 'saturn',
    name: 'Saturn',
    classification: 'Gas Giant (Ringed)',
    scene: 'solar',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 5.683e26,
    radius_m: 6.027e7,
    orbital_sma_m: 9.537 * AU,
    orbital_e: 0.0565,
    orbital_i_deg: 2.49,
    orbital_omega_deg: 339.39,
    orbital_Omega_deg: 113.72,
    orbital_M0_deg: 49.94,
    color: 0xE8D5A3,
    texture_type: 'gas_giant',
    has_rings: true,
    notes: "Saturn's iconic ring system spans ~282,000 km from inner to outer edge but is remarkably thin — typically only 10–100 metres. The rings consist mostly of water ice particles and are thought to be relatively young (100–200 million years old). Saturn's low mean density of 0.69 g/cm³ is lower than water — the planet would float in a sufficiently large ocean. Its moon Titan hosts thick nitrogen-methane atmosphere and liquid hydrocarbon lakes on its surface."
  },

  {
    id: 'uranus',
    name: 'Uranus',
    classification: 'Ice Giant',
    scene: 'solar',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 8.681e25,
    radius_m: 2.536e7,
    orbital_sma_m: 19.191 * AU,
    orbital_e: 0.0463,
    orbital_i_deg: 0.77,
    orbital_omega_deg: 96.73,
    orbital_Omega_deg: 74.00,
    orbital_M0_deg: 313.23,
    color: 0x7DE8E8,
    texture_type: 'ice_giant',
    notes: "Uranus is the coldest planet in the Solar System despite not being the most distant, with an effective temperature of −224 °C. It rotates on its side with an axial tilt of 97.8°, likely the result of a giant impact early in Solar System history. Its internal heat output is anomalously low — it radiates barely more energy than it receives from the Sun — suggesting unusual interior dynamics. Uranus has a faint system of dark rings discovered in 1977."
  },

  {
    id: 'neptune',
    name: 'Neptune',
    classification: 'Ice Giant',
    scene: 'solar',
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: 1.024e26,
    radius_m: 2.462e7,
    orbital_sma_m: 30.069 * AU,
    orbital_e: 0.0113,
    orbital_i_deg: 1.77,
    orbital_omega_deg: 273.19,
    orbital_Omega_deg: 131.78,
    orbital_M0_deg: -55.12,
    color: 0x3F51B5,
    texture_type: 'ice_giant',
    notes: "Neptune hosts the most powerful sustained winds in the Solar System, reaching 2,100 km/h. Its large moon Triton orbits in a retrograde direction, strongly suggesting it was a captured Kuiper Belt Object rather than a moon that formed in place. Neptune was the first planet discovered by mathematical prediction rather than direct observation — Urbain Le Verrier calculated its position from Uranus's orbital irregularities in 1846. Its Great Dark Spot, observed by Voyager 2 in 1989, had vanished by the time Hubble imaged Neptune in 1994."
  },

  // ─── COMPACT & EXTREME OBJECTS ───────────────────────────────────────────

  {
    id: 'sgr_a',
    name: 'Sagittarius A*',
    classification: 'Supermassive Black Hole',
    scene: 'blackhole',
    landmark: true,
    ra_h: 17, ra_m: 45, ra_s: 40.04,
    dec_deg: -29, dec_min: 0, dec_s: 28.1,
    gal_l: 359.94, gal_b: -0.04,
    mass_kg: 4.154e6 * M_SUN,
    radius_m: 1.2e10,         // event horizon radius ≈ 2 r_s / 2 (actual r_s computed dynamically)
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0x000000,
    texture_type: 'blackhole',
    notes: "Sagittarius A* is the supermassive black hole at the core of the Milky Way, located ~26,000 light-years from Earth. Its mass of 4.154 million solar masses was determined through decades of tracking the orbits of stars in the 'S-cluster' — particularly S2, which completes an orbit every 16 years at a closest approach of only 120 AU. In 2022 the Event Horizon Telescope collaboration produced the first direct image of its silhouette, confirming its Schwarzschild radius of approximately 12.4 million kilometres. Despite its enormous mass, Sgr A* is unusually faint compared to quasars, radiating at merely ~10⁻⁸ of its Eddington luminosity."
  },

  {
    id: 'ton618',
    name: 'TON 618',
    classification: 'Hyperluminous Quasar / Ultramassive Black Hole',
    scene: 'blackhole',
    ra_h: 12, ra_m: 28, ra_s: 24.9,
    dec_deg: 31, dec_min: 28, dec_s: 37.7,
    gal_l: 179.0, gal_b: 84.9,
    mass_kg: 6.6e10 * M_SUN,
    radius_m: 1.97e14,       // approximate event horizon size
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0x000000,
    texture_type: 'blackhole',
    notes: "TON 618 is one of the most massive known black holes in the universe, with an estimated mass of 66 billion solar masses — so large that the entire Solar System's orbit around the Milky Way would fit well inside its event horizon. It powers a quasar at redshift z=2.219, meaning we see it as it was ~10.4 billion years ago. Its Schwarzschild radius is roughly 196.3 billion kilometres, or about 1,300 AU. At its peak luminosity it radiated approximately 140 trillion times the total output of the Sun — rivalling the energy output of small galaxies."
  },

  {
    id: 'pulsar_psr',
    name: 'Pulsar PSR B0531+21 (Crab Pulsar)',
    classification: 'Pulsar / Neutron Star',
    scene: 'compact',
    ra_h: 5, ra_m: 34, ra_s: 31.97,
    dec_deg: 22, dec_min: 0, dec_s: 52.1,
    gal_l: 184.56, gal_b: -5.78,
    mass_kg: 1.4 * M_SUN,
    radius_m: 1.1e4,
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0x64B5F6,
    texture_type: 'neutron_star',
    notes: "The Crab Pulsar formed in a supernova explosion recorded by Chinese and Arab astronomers in 1054 AD. It rotates 30.2 times per second, emitting twin jets of electromagnetic radiation from its magnetic poles. With a surface gravity approximately 100 billion times Earth's and a density exceeding nuclear density (~5×10¹⁷ kg/m³), neutron stars represent the densest stable form of matter. Its rapid spin-down transfers rotational kinetic energy into the surrounding Crab Nebula, which glows with the energy of ~10⁵ solar luminosities."
  },

  // ─── TRAPPIST-1 SYSTEM ───────────────────────────────────────────────────

  {
    id: 'trappist1',
    name: 'TRAPPIST-1',
    classification: 'Ultra-cool M-dwarf Star',
    scene: 'trappist',
    ra_h: 23, ra_m: 6, ra_s: 29.37,
    dec_deg: -5, dec_min: 2, dec_s: 29.0,
    gal_l: 70.9, gal_b: -59.1,
    mass_kg: 0.0898 * M_SUN,
    radius_m: 0.1192 * R_SUN,
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0xFF6D3A,
    texture_type: 'star',
    notes: "TRAPPIST-1 is an ultra-cool red dwarf star 40.7 light-years from Earth, harbouring the largest known system of roughly Earth-sized planets. Despite its small size (~0.12 solar radii), it is a highly active flaring star. Its seven planets were discovered primarily through transit photometry by the TRAPPIST telescope and the Spitzer Space Telescope, with results published by Gillon et al. in Nature 2017. Because the star is so dim, its habitable zone lies within the orbits of TRAPPIST-1e, f, and g."
  },

  {
    id: 'trappist1b',
    name: 'TRAPPIST-1 b',
    classification: 'Rocky Exoplanet',
    scene: 'trappist',
    ra_h: 23, ra_m: 6, ra_s: 29.37,
    dec_deg: -5, dec_min: 2, dec_s: 29.0,
    gal_l: 70.9, gal_b: -59.1,
    mass_kg: 1.017 * 5.972e24,
    radius_m: 1.121 * 6.371e6,
    orbital_sma_m: 0.01111 * AU,
    orbital_e: 0.00622,
    orbital_i_deg: 89.56,
    orbital_omega_deg: 0, orbital_Omega_deg: 0, orbital_M0_deg: 0,
    color: 0xFF5733,
    texture_type: 'rocky',
    notes: "TRAPPIST-1 b is the innermost planet and orbits so close to its star that it completes a 'year' in just 1.51 Earth days. It receives about four times more stellar flux than Earth, making surface liquid water unlikely. Its radius is 1.121 Earth radii, and mass measurements from transit timing variations indicate a predominantly rocky composition similar to Earth's. Temperature models suggest a surface temperature exceeding 400 K on the day side."
  },

  {
    id: 'trappist1e',
    name: 'TRAPPIST-1 e',
    classification: 'Rocky Exoplanet (Habitable Zone)',
    scene: 'trappist',
    ra_h: 23, ra_m: 6, ra_s: 29.37,
    dec_deg: -5, dec_min: 2, dec_s: 29.0,
    gal_l: 70.9, gal_b: -59.1,
    mass_kg: 0.772 * 5.972e24,
    radius_m: 0.918 * 6.371e6,
    orbital_sma_m: 0.02817 * AU,
    orbital_e: 0.00510,
    orbital_i_deg: 89.86,
    orbital_omega_deg: 0, orbital_Omega_deg: 0, orbital_M0_deg: 0,
    color: 0x4FC3F7,
    texture_type: 'earth',
    notes: "TRAPPIST-1 e is considered one of the most promising potentially habitable exoplanets discovered to date. It orbits within the system's habitable zone and receives stellar flux comparable to that of Earth (0.66 S☉). Its density of ~1.02 g/cm³ is consistent with a rocky, possibly water-rich composition. Like all TRAPPIST-1 planets, it is likely tidally locked, meaning one face permanently points toward the star — but atmospheric circulation models suggest this need not preclude habitability."
  },

  // ─── GALACTIC LANDMARKS ──────────────────────────────────────────────────

  {
    id: 'andromeda',
    name: 'Andromeda Galaxy (M31)',
    classification: 'Spiral Galaxy (SA(s)b)',
    scene: 'galactic',
    landmark: true,
    ra_h: 0, ra_m: 42, ra_s: 44.3,
    dec_deg: 41, dec_min: 16, dec_s: 9.0,
    gal_l: 121.17, gal_b: -21.57,
    mass_kg: 1.5e12 * M_SUN,
    radius_m: 110000 * LY,
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0xB0C4DE,
    texture_type: 'galaxy',
    notes: "Andromeda (M31) is the closest large spiral galaxy to the Milky Way, at a distance of approximately 2.537 million light-years. It is currently approaching the Milky Way at ~110 km/s and the two galaxies are predicted to collide and merge in roughly 4.5 billion years, forming an elliptical galaxy. At roughly 1 trillion solar masses and spanning 220,000 light-years, it is significantly larger than the Milky Way. With a dark sky, Andromeda is the most distant object visible to the naked human eye, appearing as a faint smudge covering six times the full-moon diameter."
  },

  {
    id: 'pillars_creation',
    name: 'Pillars of Creation',
    classification: 'Eagle Nebula / Star-Forming Region (M16)',
    scene: 'galactic',
    landmark: true,
    ra_h: 18, ra_m: 18, ra_s: 48.0,
    dec_deg: -13, dec_min: 49, dec_s: 0.0,
    gal_l: 16.95, gal_b: 0.80,
    mass_kg: 200 * M_SUN,  // approximate mass of main pillar
    radius_m: 4 * LY,
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0x8B6914,
    texture_type: 'nebula',
    notes: "The Pillars of Creation are towering columns of cool molecular hydrogen and dust within the Eagle Nebula (M16), located ~6,500 light-years away. They are sculpted by intense ultraviolet radiation and stellar winds from a cluster of young massive stars just off-frame. The 'evaporating gaseous globules' (EGGs) at the pillar tips are dense pockets that may be collapsing to form new stars. A Chandra X-ray observation found evidence of a shock wave suggesting a nearby supernova occurred ~8,000–9,000 years ago — meaning the pillars may already have been destroyed, but we won't see it for millennia due to light travel time."
  },

  {
    id: 'crab_nebula',
    name: 'Crab Nebula (M1)',
    classification: 'Supernova Remnant',
    scene: 'galactic',
    landmark: true,
    ra_h: 5, ra_m: 34, ra_s: 32.0,
    dec_deg: 22, dec_min: 0, dec_s: 52.0,
    gal_l: 184.56, gal_b: -5.78,
    mass_kg: 2 * M_SUN,
    radius_m: 5.5 * LY,
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0xFF6B6B,
    texture_type: 'nebula',
    notes: "The Crab Nebula is the remnant of a supernova explosion recorded in 1054 AD, now spanning approximately 11 light-years at a distance of 6,500 light-years. It is powered by the Crab Pulsar at its centre, which injects high-energy electrons into the nebula via synchrotron radiation, producing its characteristic bluish-white glow. The nebula is expanding at ~1,500 km/s and is one of the most studied objects in observational astronomy, serving as a calibration source for space-based X-ray and gamma-ray telescopes."
  },

  {
    id: 'orion_arm',
    name: 'Solar System / Orion Arm',
    classification: 'Galactic Landmark',
    scene: 'galactic',
    landmark: true,
    ra_h: 0, ra_m: 0, ra_s: 0,
    dec_deg: 0, dec_min: 0, dec_s: 0,
    gal_l: 0, gal_b: 0,
    mass_kg: M_SUN,   // just the Sun's mass as a placeholder
    radius_m: 6.957e8,
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0xFFD54F,
    texture_type: 'star',
    notes: "Our Solar System resides in the Orion–Cygnus Arm, a minor spiral arm of the Milky Way located between the larger Sagittarius and Perseus arms, approximately 26,000 light-years from the galactic centre. The Sun orbits the galactic centre at ~220 km/s, completing one galactic year in approximately 225–250 million years. The local neighbourhood within ~300 light-years contains several hundred stars; the nearest stellar system, Alpha Centauri, is 4.37 light-years away. Earth's position in a relatively stable, low-radiation region of the galaxy is considered a possible factor in enabling complex life to persist."
  },

  {
    id: 'globular_47tuc',
    name: '47 Tucanae (NGC 104)',
    classification: 'Globular Cluster',
    scene: 'galactic',
    ra_h: 0, ra_m: 24, ra_s: 5.2,
    dec_deg: -72, dec_min: 4, dec_s: 52.0,
    gal_l: 305.89, gal_b: -44.89,
    mass_kg: 7e5 * M_SUN,
    radius_m: 120 * LY,
    orbital_sma_m: 0,
    orbital_e: 0,
    orbital_i_deg: 0,
    color: 0xFFF9C4,
    texture_type: 'cluster',
    notes: "47 Tucanae is the second-brightest globular cluster in the sky, visible to the naked eye near the Small Magellanic Cloud. It contains roughly 1 million stars in a sphere about 120 light-years across, orbiting the Milky Way at a distance of ~15,000 light-years. The cluster is ~13 billion years old, making it among the oldest structures in the Galaxy. The dense stellar environment has produced an unusual population of exotic objects including ~25 millisecond pulsars spun up through stellar interactions."
  },

]);

/** Fast lookup by id */
export const CATALOGUE_MAP = new Map(CATALOGUE.map(e => [e.id, e]));
