# ORION-NEXUS — Requirements Specification
**Version:** 1.0.0  
**Status:** Approved  
**Hackathon:** Kiroween 2026

---

## 1. Purpose

ORION-NEXUS is an offline-first, zero-dependency interactive space exploration and gravity simulation web application. It runs entirely in the browser from a single HTML file (with companion JS/CSS modules) using Three.js loaded from a local vendor bundle. No server, no network calls, no paid APIs, no LLMs.

---

## 2. Functional Requirements

### 2.1 Multi-Scale Galactic Explorer ("Google Maps for the Galaxy")

| ID | Requirement |
|----|-------------|
| FR-01 | The application SHALL render a procedural 3D Milky Way galaxy at 100,000 ly scale using particle systems (minimum 80,000 stars) with four distinct spiral arms, a galactic bulge, dust lane darkening, and globular cluster halos. |
| FR-02 | The application SHALL support seamless zoom across four named scales: Galactic (100,000 ly), Stellar System (≤ 10 ly), Compact Object (≤ 0.01 ly), and Body Surface (km). The scale bar HUD SHALL update dynamically to match the current view. |
| FR-03 | The application SHALL render the Solar System at Stellar scale with the Sun and all 8 planets (Mercury through Neptune) using scientifically accurate relative orbital semi-major axes (AU), eccentricities, inclinations, and axial tilts sourced from NASA/JPL mean elements. |
| FR-04 | The application SHALL render TRAPPIST-1 as an alternative stellar system selectable from the navigation panel. |
| FR-05 | The application SHALL render Sagittarius A* with a relativistic accretion disk (Doppler-shifted color gradient), a photon sphere ring, and gravitational lensing distortion. TON 618 and a generic Pulsar/Neutron Star SHALL also be selectable as compact object views. |
| FR-06 | The application SHALL place clickable landmark pins on: Sagittarius A*, the Solar System / Orion Arm, the Pillars of Creation, the Crab Nebula, and Andromeda (M31) at the galactic scale. |

### 2.2 Click-Anywhere Telemetry Inspector

| ID | Requirement |
|----|-------------|
| FR-07 | Clicking any named celestial body SHALL open a glassmorphism HUD card ("Telemetry Inspector") anchored near the clicked object. |
| FR-08 | Clicking empty space at galactic or stellar scale SHALL drop a glowing targeting reticle and open a Telemetry Inspector showing estimated galactic coordinates (RA/Dec and Galactic l/b) for that position. |
| FR-09 | The Telemetry Inspector SHALL display: object name, classification, astronomical coordinates (RA/Dec + Galactic l/b), mass (M☉ and kg), radius (km), mean density (kg/m³), surface gravity (m/s²), escape velocity (km/s), orbital period (if applicable), Schwarzschild radius (m), and 3–4 sentences of astrophysical field notes. |
| FR-10 | All values in the Telemetry Inspector SHALL be computed from embedded scientific constants and catalogue data — never hardcoded display strings without backing computation. |

### 2.3 Interactive Gravity & Spacetime Lab

| ID | Requirement |
|----|-------------|
| FR-11 | The application SHALL provide a "Spacetime Curvature" toggle that overlays a deformable 3D grid mesh beneath the active scene. Grid vertex displacement SHALL be proportional to the gravitational potential Φ = -GM/r at each mesh vertex. |
| FR-12 | The Orbital Sandbox SHALL expose three continuous sliders: Central Body Mass M (10²³ kg – 10³² kg, logarithmic), Orbiter Distance r (1 – 1000 AU or 1 – 100 Schwarzschild radii for black hole mode), and Tangential Velocity v (0 – 2× escape velocity). |
| FR-13 | The Orbital Sandbox SHALL offer four one-click orbit presets: Circular Orbit, Elliptical Comet (e ≈ 0.9), Hyperbolic Escape (e > 1), and Roche Limit / Tidal Disruption approach. |
| FR-14 | Orbital motion SHALL be integrated using Velocity Verlet with an adaptive time-step that keeps per-step error below 10⁻⁶ in normalized units. The simulation SHALL display live: speed (km/s), gravitational force F (N), kinetic energy KE (J), potential energy PE (J), and total mechanical energy E (J). |
| FR-15 | The Relativity Calculator panel SHALL provide a slider for radial distance r from the event horizon (1 r_s – 100 r_s). It SHALL compute and display in real time: Gravitational Time Dilation factor (Δt'/Δt), Gravitational Redshift (z), and render concentric lensing rings scaled by the Einstein ring radius. |

### 2.4 Visual & UI Requirements

| ID | Requirement |
|----|-------------|
| FR-16 | The application SHALL target 60 FPS on a mid-range GPU at 1080p and SHALL remain usable (≥ 30 FPS) at 4K resolution. All canvas sizes SHALL be set to `window.devicePixelRatio` for crisp HiDPI/4K rendering. |
| FR-17 | The background SHALL be deep obsidian (#03050A) with at least three depth layers of parallax star particles. Luminous objects SHALL emit bloom glow via an UnrealBloomPass (or equivalent shader-based bloom). |
| FR-18 | All HUD panels SHALL use glassmorphism styling: `backdrop-filter: blur(12px)`, semi-transparent dark background, 1px luminous border, and Inter or Space Grotesk typeface loaded from local vendor assets. |
| FR-19 | A persistent HUD SHALL show: current scale label, dynamic scale bar (units update from ly → AU → km), active simulation time and time-warp speed selector (Pause / 1× / 100× / 10,000×), and FPS counter. |
| FR-20 | All scene transitions (scale jumps, panel opens, preset changes) SHALL use smooth eased camera animations ≤ 1.2 s. No hard cuts. |

### 2.5 Architecture & Offline Requirements

| ID | Requirement |
|----|-------------|
| FR-21 | The application SHALL consist of `index.html` plus ES-module JS files under `src/` and CSS under `src/ui/`. It SHALL function fully offline with Three.js vendored locally at `vendor/three.module.min.js`. |
| FR-22 | The application SHALL contain zero calls to `fetch()`, `XMLHttpRequest`, or any external URL at runtime. All astronomical data SHALL be embedded as JS constants. |
| FR-23 | All physics constants (G, c, M☉, AU, ly, pc) SHALL be defined once in `src/core/constants.js` and imported everywhere else. No magic numbers elsewhere in physics code. |
| FR-24 | The codebase SHALL be organized into named modules: `Galaxy`, `SolarSystem`, `BlackHole`, `OrbitalSandbox`, `RelativityCalc`, `SpacetimeGrid`, `TelemetryInspector`, `HUD`, `Controls`, `Renderer`. |

---

## 3. Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-01 | Physics accuracy: all computed values SHALL match published NASA/ESA catalogue values to within 1% for well-characterized objects (Sun, Earth, known planets). |
| NFR-02 | Accessibility: all interactive controls SHALL be keyboard-navigable. HUD text SHALL meet WCAG AA contrast ratio (≥ 4.5:1 against the dark background). |
| NFR-03 | The project SHALL include `README.md`, `LICENSE` (MIT), `.gitignore`, and all `.kiro/` configuration files committed to the repository root. |
| NFR-04 | No external runtime dependencies beyond Three.js r158 (vendored). No build step required; the app opens directly from `index.html` via a local HTTP server or `file://` with `--allow-file-access-from-files`. |

---

## 4. Data Sources & Scientific Constants

All embedded catalogue data is sourced from:
- NASA/JPL Horizons planetary fact sheets (orbital elements)
- IAU 2015 nominal solar/planetary values
- Event Horizon Telescope Collaboration 2019 (Sgr A* mass)
- TRAPPIST-1 system: Gillon et al. 2017 (Nature)
