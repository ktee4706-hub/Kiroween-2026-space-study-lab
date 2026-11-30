# ⬡ ORION-NEXUS
### 4K Interactive Galactic Explorer & Gravity Lab
*Kiroween 2026 Hackathon Submission*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![No dependencies](https://img.shields.io/badge/runtime%20deps-zero-brightgreen)
![Offline first](https://img.shields.io/badge/offline-first-success)

---

## Overview

ORION-NEXUS is a **fully offline, zero-external-dependency** interactive space simulation that runs in any modern browser from a single `index.html`. It combines:

- **"Google Maps for the Galaxy"** — seamless zoom from the full Milky Way spiral down to individual planetary orbits and black hole event horizons
- **Real-time Newtonian + Relativistic physics** — Velocity Verlet orbital integration, Schwarzschild time dilation, gravitational redshift, and Einstein ring visualisation
- **Click-anywhere telemetry** — click any object or empty-space coordinate to get a glassmorphism card with computed astrophysical data

---

## Quick Start

```bash
# Clone the repository
git clone https://github.com/your-username/orion-nexus.git
cd orion-nexus

# Serve with any static HTTP server:
npx serve .
# — or —
python -m http.server 8080
# — or —
# Open index.html directly (Chrome only: launch with --allow-file-access-from-files)
```

Navigate to `http://localhost:8080` and explore.

> **No build step required.** `index.html` loads everything via ES modules from the local `vendor/` and `src/` directories.

---

## Scenes

| Scene | Access | Description |
|-------|--------|-------------|
| 🌌 Milky Way | Nav panel | Procedural 4-arm spiral galaxy with 80,000+ stars, bulge, dust lanes, 12 globular clusters |
| ☀️ Solar System | Nav panel | All 8 planets with Keplerian orbital mechanics, Saturn's rings, Earth's Moon |
| 🔴 TRAPPIST-1 | Nav panel | Ultra-cool M-dwarf with 3 representative exoplanets |
| ⚫ Sagittarius A* | Nav panel | Supermassive black hole with Doppler-shifted accretion disk and lensing |
| ⚫ TON 618 | Nav panel | Ultramassive quasar (66 billion M☉) |
| 💫 Crab Pulsar | Nav panel | Rotating neutron star with animated emission jets |
| ⚙️ Orbital Sandbox | Nav panel | Velocity Verlet integrator — sliders for mass, distance, velocity; 4 orbit presets |

---

## Interactions

| Action | Result |
|--------|--------|
| Click any planet / star / black hole | Opens Telemetry Inspector with computed astrophysical data |
| Click empty space (galactic/stellar scale) | Drops a reticle + shows galactic coordinate card |
| ⬡ Spacetime Grid button | Toggles rubber-sheet gravitational deformation mesh |
| Time Warp buttons (1× / 100× / 10,000×) | Accelerates simulation clock |
| Orbital Sandbox sliders | Reconfigures central mass, orbiter distance, velocity in real time |
| Orbit presets | Instantly sets circular / elliptical / hyperbolic / Roche scenarios |
| Relativity Calculator slider | Live Schwarzschild time dilation and redshift at any distance from horizon |

---

## Architecture

```
index.html                 Single shell, import maps, no CDN
├── vendor/                Three.js r158 + addons (all local)
└── src/
    ├── core/
    │   ├── constants.js   Single source for G, c, M☉, AU, ly …
    │   ├── Renderer.js    WebGLRenderer + UnrealBloom composer
    │   ├── Controls.js    OrbitControls + Scale FSM
    │   └── App.js         Scene graph, RAF loop, event wiring
    ├── modules/
    │   ├── Galaxy.js      Procedural Milky Way (logarithmic spirals, Plummer bulge)
    │   ├── SolarSystem.js Kepler solver, planet textures, rings
    │   ├── BlackHole.js   Accretion disk shader, photon ring, lensing
    │   ├── Pulsar.js      Neutron star with jet beams
    │   ├── OrbitalSandbox.js Velocity Verlet + live energy readout
    │   ├── SpacetimeGrid.js  Deformable rubber-sheet mesh
    │   └── RelativityCalc.js Pure physics functions
    ├── ui/
    │   ├── styles.css     Full stylesheet (glassmorphism, 4K media queries)
    │   ├── HUD.js         FPS, scale bar, time warp, coords
    │   ├── TelemetryInspector.js  Click card
    │   ├── NavPanel.js    Scene selector
    │   └── SandboxControls.js    Slider panel
    ├── data/
    │   └── catalogue.js   25+ embedded astronomical objects (SI units)
    └── shaders/
        ├── starVertex.glsl.js
        ├── starFragment.glsl.js
        ├── accretionVertex.glsl.js
        └── accretionFragment.glsl.js
```

---

## Physics Engine

All physics constants live in `src/core/constants.js`. Computed values are derived, never hardcoded:

| Formula | File |
|---------|------|
| Schwarzschild radius: `r_s = 2GM/c²` | constants.js |
| Escape velocity: `v_e = √(2GM/r)` | constants.js |
| Surface gravity: `g = GM/r²` | constants.js |
| Kepler's equation (Newton-Raphson, 10 iter.) | SolarSystem.js |
| Velocity Verlet integration (adaptive dt) | OrbitalSandbox.js |
| Time dilation: `Δt′ = Δt√(1 − r_s/r)` | RelativityCalc.js |
| Gravitational redshift: `z = 1/√(1 − r_s/r) − 1` | RelativityCalc.js |
| Doppler boost: `I_obs = I_emit(1 + β cosφ)⁴` | accretionFragment.glsl.js |
| Orbital period: `T = 2π√(a³/GM)` | constants.js |

---

## Accuracy Targets

| Quantity | Target | Method |
|----------|--------|--------|
| Planetary orbital positions | ±1% (JPL J2000 mean elements) | Kepler solver |
| Schwarzschild radius | Exact | Algebraic: `2GM/c²` |
| Time dilation factor | Exact | Schwarzschild metric |
| Orbital energy conservation | < 0.1% drift / 1000 steps | Velocity Verlet |

---

## Data Sources

- **NASA/JPL Horizons** — planetary orbital elements (J2000 mean elements)
- **IAU 2015** — nominal solar/planetary values
- **Event Horizon Telescope Collaboration 2019** — Sgr A* mass
- **Gillon et al. 2017 (Nature)** — TRAPPIST-1 system parameters
- **EHT / VLBI observations** — TON 618 mass estimate

---

## Kiro Development Configuration

| File | Purpose |
|------|---------|
| `.kiro/specs/orion-nexus/requirements.md` | Functional requirements |
| `.kiro/specs/orion-nexus/design.md` | Architecture & module design |
| `.kiro/specs/orion-nexus/tasks.md` | Implementation task list |
| `.kiro/steering/orion-standards.md` | Engineering standards (physics accuracy, 60 FPS, zero deps) |
| `.kiro/hooks/on-save.md` | Save-time checklist hook |

---

## Browser Compatibility

Requires WebGL 2 (available in Chrome 90+, Firefox 90+, Edge 90+, Safari 15+).  
No Node.js, no npm, no bundler.

---

## License

[MIT](LICENSE) © 2026 ORION-NEXUS Contributors
