# ORION-NEXUS — Design Specification
**Version:** 1.0.0  
**Status:** Approved

---

## 1. Architecture Overview

```
index.html
├── vendor/three.module.min.js        (Three.js r158, local)
├── src/
│   ├── main.js                       (entry point, bootstraps App)
│   ├── core/
│   │   ├── constants.js              (G, c, M_sun, AU, ly, all SI)
│   │   ├── Renderer.js               (WebGLRenderer, composer, bloom)
│   │   ├── Controls.js               (OrbitControls wrapper + scale FSM)
│   │   └── App.js                    (scene graph root, update loop)
│   ├── modules/
│   │   ├── Galaxy.js                 (procedural Milky Way particle system)
│   │   ├── SolarSystem.js            (planets, orbits, ephemeris)
│   │   ├── BlackHole.js              (Sgr A*, TON 618, accretion disk)
│   │   ├── Pulsar.js                 (neutron star with jet beams)
│   │   ├── OrbitalSandbox.js         (Velocity Verlet integrator + scene)
│   │   ├── SpacetimeGrid.js          (rubber-sheet mesh deformation)
│   │   └── RelativityCalc.js         (time dilation, redshift, lensing)
│   ├── ui/
│   │   ├── HUD.js                    (persistent overlay, scale bar, FPS)
│   │   ├── TelemetryInspector.js     (click card, glassmorphism panel)
│   │   ├── NavPanel.js               (scene selector sidebar)
│   │   ├── SandboxControls.js        (slider panel for orbital lab)
│   │   └── styles.css                (all CSS, no frameworks)
│   ├── data/
│   │   └── catalogue.js              (embedded astronomical catalogue)
│   └── shaders/
│       ├── starVertex.glsl.js        (point sprite vertex shader)
│       ├── starFragment.glsl.js      (soft glow point fragment shader)
│       ├── accretionVertex.glsl.js   (accretion disk vertex shader)
│       └── accretionFragment.glsl.js (Doppler + temperature gradient)
├── .kiro/
│   ├── specs/orion-nexus/            (this spec)
│   ├── steering/orion-standards.md
│   └── hooks/on-save.md
├── README.md
└── LICENSE
```

---

## 2. Module Design

### 2.1 `core/constants.js`
Exports a frozen `PHYSICS` object:
```js
export const PHYSICS = Object.freeze({
  G:      6.674e-11,   // m³ kg⁻¹ s⁻²
  c:      2.998e8,     // m/s
  M_SUN:  1.989e30,    // kg
  R_SUN:  6.957e8,     // m
  AU:     1.496e11,    // m
  LY:     9.461e15,    // m
  PC:     3.086e16,    // m
  G_STD:  9.807,       // m/s² (standard gravity)
});
```
All physics modules import from here. No physics constant appears as a bare number anywhere else.

### 2.2 `core/Renderer.js`
- Creates `THREE.WebGLRenderer` with `antialias: true`, `powerPreference: 'high-performance'`, pixel ratio capped at `Math.min(devicePixelRatio, 2)` for performance, but overridable to full `devicePixelRatio` for 4K screenshot mode.
- Attaches `EffectComposer` with:
  1. `RenderPass` (base scene)
  2. `UnrealBloomPass` (threshold 0.2, strength 1.4, radius 0.7)
  3. `OutputPass` (tone mapping + gamma)
- Exposes `setSize(w, h)` for responsive resize.

### 2.3 `core/Controls.js`
- Wraps `THREE.OrbitControls` with damping.
- Maintains a **Scale FSM** with four states: `GALACTIC`, `STELLAR`, `COMPACT`, `SURFACE`.
- State transitions trigger: camera easing tween (1.0 s ease-in-out), scene module swap, HUD scale bar update.
- Mouse wheel delta accumulates; a threshold crossing triggers a scale jump with a zoom-in animation before the new scene loads.

### 2.4 `modules/Galaxy.js`
Procedural generation (runs once at init, deterministic with fixed seed):
- **Spiral arms:** 4 arms, each described by a logarithmic spiral `r = a·e^(b·θ)`. Each arm seeds ~15,000 stars with Gaussian scatter perpendicular to the arm tangent (σ ≈ 0.08 of arm length).
- **Bulge:** 10,000 stars drawn from a Plummer sphere profile `ρ ∝ (r²+a²)^(-5/2)` centered at the galactic origin.
- **Dust lanes:** Particle opacity modulated by a 2D Perlin noise function evaluated in the galactic plane; darker regions between spiral arms.
- **Color:** Stars colored on a temperature-based spectrum (O/B = blue-white, G/K = yellow-orange, M = red) with probability weights matching the initial mass function.
- **Globular clusters:** 12 clusters placed at canonical positions (e.g., 47 Tuc, Omega Centauri analogs), each a Plummer sphere of 400 stars.
- Total geometry: one `THREE.Points` object per category (arms, bulge, clusters) = 3 draw calls.

### 2.5 `modules/SolarSystem.js`
- Orbital elements sourced from `data/catalogue.js` (a, e, i, Ω, ω, M₀ for epoch J2000).
- Position computed from Kepler's equation (Newton-Raphson solver, 10 iterations) every frame, scaled to scene units (1 AU = 10 scene units at stellar scale).
- Planet meshes: `THREE.SphereGeometry` with per-planet color maps defined as `THREE.CanvasTexture` procedurally generated (no image files needed).
- Saturn's rings: `THREE.RingGeometry` with a radial opacity gradient shader.
- Orbit paths: `THREE.Line` with `THREE.EllipseCurve`, dashed and dimly glowing.
- Earth's Moon included as a sub-object of Earth.

### 2.6 `modules/BlackHole.js`
- Event horizon: solid black sphere of radius r_s = 2GM/c².
- Photon sphere: wireframe ring at r = 1.5 r_s, animated slow rotation.
- Accretion disk: flat `THREE.RingGeometry` subdivided into 128 radial segments. The fragment shader evaluates:
  - Radial temperature T(r) ∝ r^(-3/4) → maps to blackbody color (cool red outer → hot blue-white inner).
  - Doppler boost: left/right asymmetric brightness `I_obs = I_emit · (1 + v/c·cosφ)⁴` (special-relativistic Doppler approximation, v = √(GM/r)/c).
- Gravitational lensing: a screen-space post-process pass displaces UV coordinates by `δUV = (r_s / r_screen)² · normalize(uv - center)` to warp background stars near the black hole.
- Three selectable objects: Sgr A* (M = 4.15×10⁶ M☉), TON 618 (M = 6.6×10¹⁰ M☉), custom mass.

### 2.7 `modules/OrbitalSandbox.js`
Velocity Verlet integrator:
```
a_n   = F(x_n) / m
x_n+1 = x_n + v_n·dt + 0.5·a_n·dt²
a_n+1 = F(x_n+1) / m
v_n+1 = v_n + 0.5·(a_n + a_n+1)·dt
```
- Adaptive `dt`: if `|Δr| > ε·r`, halve dt; if `|Δr| < ε·r/4`, double dt (ε = 10⁻⁵).
- Renders: central body sphere, orbiter sphere, `THREE.Line` trail (last 500 positions).
- Live readouts sent to `HUD.updateSandboxReadout()` every frame.

### 2.8 `modules/SpacetimeGrid.js`
- `THREE.PlaneGeometry(size, size, 80, 80)` rotated flat (XZ plane) below the active scene.
- Each vertex Y-displacement: `y = -k · Σᵢ Mᵢ / |r - rᵢ|` clamped to avoid singularity.
- k is a display scale factor (not physical). Updated on every frame via `geometry.attributes.position.needsUpdate = true`.
- Material: `THREE.MeshBasicMaterial` wireframe with emissive cyan tint and low opacity.

### 2.9 `modules/RelativityCalc.js`
Stateless computation functions (pure, testable):
```js
timeDilation(r, r_s)  → sqrt(1 - r_s/r)         // Schwarzschild factor
redshift(r, r_s)      → 1/timeDilation(r,r_s) - 1 // gravitational redshift z
einsteinRingRadius(D_L, D_S, M) → sqrt(4GM/c² · D_LS/(D_L·D_S))
escapeVelocity(M, r)  → sqrt(2GM/r)
schwarzschildRadius(M)→ 2GM/c²
orbitalPeriod(M, a)   → 2π·sqrt(a³/(GM))
surfaceGravity(M, r)  → GM/r²
```
UI panel renders lensing rings as SVG `<circle>` elements scaled by `einsteinRingRadius`.

### 2.10 `ui/TelemetryInspector.js`
- DOM overlay panel (absolute positioned over the canvas).
- On celestial body click: looks up `catalogue.js` entry, computes derived values via `RelativityCalc.js`, renders HTML card.
- On empty-space click: raycasts to galactic plane, converts Three.js world coords to RA/Dec using `worldToRADec(x, y, z, scale)`, renders card with coordinate data.
- Card close: click X or click elsewhere on canvas.
- Animation: CSS `transform: scale(0) → scale(1)` + opacity transition, 200 ms.

### 2.11 `ui/HUD.js`
Persistent DOM overlay (never unmounted):
- Top-left: ORION-NEXUS logo + current scale label.
- Top-right: FPS counter (rolling 60-frame average), time-warp selector buttons.
- Bottom: dynamic scale bar (SVG line + text, recalculates length in scene units → real units every frame).
- Bottom-right: active scene name + coordinates of camera center.

---

## 3. Data Model — `data/catalogue.js`

Each catalogue entry:
```js
{
  id: 'earth',
  name: 'Earth',
  classification: 'Terrestrial Planet',
  ra_h: 0, ra_m: 0, ra_s: 0,       // RA (varies; use mean ecliptic reference)
  dec_deg: 0, dec_min: 0, dec_s: 0, // Dec
  gal_l: 0, gal_b: 0,               // Galactic coords (degrees)
  mass_kg: 5.972e24,
  radius_m: 6.371e6,
  orbital_sma_m: 1.496e11,          // semi-major axis
  orbital_e: 0.0167,
  orbital_i_deg: 0.0,
  notes: "Third planet from the Sun..."
}
```
Complete entries for: Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, Moon, Sgr A*, TON 618, Pulsar PSR B1919+21 (generic neutron star), TRAPPIST-1, TRAPPIST-1b through g, Andromeda M31, Crab Nebula, Pillars of Creation, Orion Nebula, 47 Tuc (globular cluster).

---

## 4. Rendering Pipeline

```
App.update(dt)
 ├── Controls.update()          → camera matrix
 ├── ActiveScene.update(dt)     → move planets, integrate orbits
 ├── SpacetimeGrid.update()     → displace mesh vertices
 └── Renderer.render()
      ├── RenderPass             → base scene
      ├── UnrealBloomPass        → glow on bright objects
      └── OutputPass             → final to canvas
```

Frame budget target (1080p, mid GPU):
- Scene update:    ~2 ms
- Draw calls:      ~30 (batched geometry)
- Post-processing: ~3 ms
- Total:           < 16.7 ms (60 FPS)

---

## 5. Visual Design Language

| Token | Value |
|-------|-------|
| Background | `#03050A` |
| Panel glass bg | `rgba(5, 12, 28, 0.72)` |
| Panel border | `rgba(100, 180, 255, 0.25)` |
| Accent cyan | `#4FC3F7` |
| Accent gold | `#FFD54F` |
| Danger red | `#EF5350` |
| Grid lines | `rgba(0, 230, 255, 0.35)` |
| Body text | `#C9D6E3` |
| Label text | `#7B9EB8` |
| Typeface | Space Grotesk (local woff2) / system-ui fallback |
| Border radius (panels) | `12px` |
| Blur (glassmorphism) | `blur(12px) saturate(180%)` |

---

## 6. Coordinate System Conventions

- Three.js world space: Y-up, right-handed.
- Galactic scale: 1 Three.js unit = 1,000 ly. Galaxy radius ≈ 50 units.
- Stellar scale: 1 Three.js unit = 1 AU. Solar System radius ≈ 40 units.
- Compact scale: 1 Three.js unit = 1 Schwarzschild radius of active object.
- RA/Dec conversion: standard spherical to Cartesian with galactic north pole at (l=0°, b=90°).
