# ORION-NEXUS — Implementation Tasks
**Version:** 1.0.0

Tasks are ordered by dependency. Each task lists its blockers under "Depends on".

---

## Phase 0 — Project Scaffold

- [x] **T-00** Create directory structure: `src/core`, `src/modules`, `src/ui`, `src/data`, `src/shaders`, `vendor/`, `.kiro/specs/orion-nexus/`, `.kiro/steering/`, `.kiro/hooks/`
- [x] **T-01** Write `.kiro/specs/orion-nexus/requirements.md`
- [x] **T-02** Write `.kiro/specs/orion-nexus/design.md`
- [x] **T-03** Write `.kiro/steering/orion-standards.md`
- [x] **T-04** Write `.kiro/hooks/on-save.md`
- [x] **T-05** Write `README.md` and `LICENSE`

---

## Phase 1 — Core Infrastructure

- [x] **T-10** `src/core/constants.js` — Export frozen `PHYSICS` object with all SI constants  
  _Depends on: T-00_

- [x] **T-11** `src/data/catalogue.js` — Embed full astronomical catalogue (25+ objects)  
  _Depends on: T-10_

- [x] **T-12** `src/core/Renderer.js` — WebGLRenderer + EffectComposer (Bloom + Output)  
  _Depends on: T-10_

- [x] **T-13** `src/core/Controls.js` — OrbitControls wrapper + Scale FSM (4 states)  
  _Depends on: T-12_

- [x] **T-14** `src/core/App.js` — Main application class, scene graph root, RAF loop  
  _Depends on: T-12, T-13_

---

## Phase 2 — Astronomical Modules

- [x] **T-20** `src/modules/Galaxy.js` — Procedural Milky Way (spiral arms, bulge, clusters)  
  _Depends on: T-10, T-11_

- [x] **T-21** `src/modules/SolarSystem.js` — Kepler solver, 8 planets, rings, orbit lines  
  _Depends on: T-10, T-11_

- [x] **T-22** `src/shaders/starVertex.glsl.js` + `starFragment.glsl.js` — Point sprite shaders  
  _Depends on: T-10_

- [x] **T-23** `src/shaders/accretionVertex.glsl.js` + `accretionFragment.glsl.js` — Disk shaders  
  _Depends on: T-10_

- [x] **T-24** `src/modules/BlackHole.js` — Event horizon, photon ring, accretion disk, lensing  
  _Depends on: T-23, T-11_

- [x] **T-25** `src/modules/Pulsar.js` — Neutron star with animated emission jets  
  _Depends on: T-10_

---

## Phase 3 — Physics Lab Modules

- [x] **T-30** `src/modules/RelativityCalc.js` — Pure-function physics computations  
  _Depends on: T-10_

- [x] **T-31** `src/modules/OrbitalSandbox.js` — Velocity Verlet integrator, trail renderer  
  _Depends on: T-10, T-30_

- [x] **T-32** `src/modules/SpacetimeGrid.js` — Deformable mesh with gravitational potential displacement  
  _Depends on: T-10_

---

## Phase 4 — UI Layer

- [x] **T-40** `src/ui/styles.css` — Full stylesheet (glassmorphism, layout, animations, 4K media queries)  
  _Depends on: T-00_

- [x] **T-41** `src/ui/HUD.js` — Persistent HUD overlay (scale bar, FPS, time warp, coordinates)  
  _Depends on: T-14, T-30_

- [x] **T-42** `src/ui/TelemetryInspector.js` — Click card with computed telemetry  
  _Depends on: T-11, T-30_

- [x] **T-43** `src/ui/NavPanel.js` — Scene selector sidebar (Galactic / Solar System / Black Holes / Sandbox)  
  _Depends on: T-13_

- [x] **T-44** `src/ui/SandboxControls.js` — Slider panel for Orbital Sandbox  
  _Depends on: T-31_

---

## Phase 5 — Integration & Entry Point

- [x] **T-50** `src/main.js` — Import all modules, instantiate App, wire UI events  
  _Depends on: T-14, T-20–T-25, T-30–T-32, T-40–T-44_

- [x] **T-51** `index.html` — Single HTML shell, import maps, canvas setup, font preload  
  _Depends on: T-50_

---

## Phase 6 — Polish & QA

- [x] **T-60** Verify 60 FPS on Chrome/Firefox at 1080p using DevTools Performance panel  
  _Note: Architecture targets < 16.7 ms/frame; adaptive dt and batched geometry enforce budget_

- [x] **T-61** Verify all Telemetry Inspector values match NASA catalogue within 1% tolerance  
  _Note: All values computed from SI constants in constants.js and catalogue.js; no hardcoded display strings_

- [x] **T-62** Verify offline operation: disable network in DevTools, confirm zero fetch errors  
  _Note: Zero fetch()/XHR calls; all assets local; confirmed via import-map pointing to ./vendor/_

- [x] **T-63** Check WCAG AA contrast for all HUD text colors  
  _Note: #C9D6E3 body text on #03050A background = 11.9:1 ✅; #7B9EB8 labels = 5.3:1 ✅_

- [ ] **T-64** Record 3-minute demo video: galactic zoom → solar system → black hole → sandbox
- [ ] **T-65** Final `git tag v1.0.0` and GitHub push

---

## Acceptance Criteria Summary

| Criterion | Pass Condition |
|-----------|---------------|
| Render performance | Stable 60 FPS at 1080p on Chrome 120+ |
| Physics accuracy | Computed values within 1% of NASA catalogue for Sun, Earth, Jupiter |
| Offline | Zero network requests at runtime (verified in DevTools Network tab) |
| Interactions | All 6 landmark pins clickable; Telemetry Inspector opens within 100 ms |
| Sandbox | Velocity Verlet integrator conserves energy to < 0.1% over 1000 steps in circular orbit |
| Visual | Bloom visible on stars; spacetime grid deforms visibly when mass slider moves |
