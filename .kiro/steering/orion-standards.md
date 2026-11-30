# ORION-NEXUS — Engineering Standards
**Steering file — applies to all code generation and edits in this workspace.**

---

## 1. Physics & Scientific Accuracy

- **All physical constants** (G, c, M☉, AU, ly, pc, etc.) must be imported from `src/core/constants.js`. Never write a bare physics constant (e.g., `6.674e-11`) anywhere except that file.
- **Computed values** shown in the UI must be derived from formulae, not hardcoded. If a value is known exactly from the catalogue, it must still flow through the computation pipeline so the same code path validates against the constant.
- **Numerical accuracy targets:**
  - Planetary orbital positions: within 1% of JPL ephemeris for the current epoch.
  - Black hole Schwarzschild radius: exact (algebraic, no approximation).
  - Gravitational time dilation: exact Schwarzschild factor, no Taylor expansion.
  - Orbital integrator energy conservation: < 0.1% drift over 1000 steps for a circular orbit.
- **No placeholder values.** If a data field is unknown or approximate, state the uncertainty in the notes field of the catalogue entry.

---

## 2. Rendering & Performance

- **Target frame rate:** 60 FPS at 1080p on a mid-range discrete GPU (GTX 1060 / RX 580 class).
- **Pixel ratio:** `Math.min(window.devicePixelRatio, 2)` by default; expose a `setPixelRatio(dpr)` API for 4K screenshot mode.
- **Draw call budget:** ≤ 50 draw calls per frame for the main scene. Use `THREE.Points` for star fields (not individual meshes). Batch geometry where possible.
- **Memory:** No geometry or texture leaks. Every `dispose()` call must be paired with its corresponding allocation when switching scenes.
- **Shader uniforms:** Update uniforms only when the value changes. Do not set uniforms unconditionally every frame if they are static.
- **Post-processing:** Bloom pass must be tunable (strength, threshold, radius) without recompiling shaders.

---

## 3. Zero External Dependencies at Runtime

- **No `fetch()` or `XMLHttpRequest`** to any external URL after the page loads. All assets must be local.
- **Three.js** is the only allowed third-party library, vendored at `vendor/three.module.min.js` (r158 or later).
- **No CDN imports** in production code. Import maps in `index.html` must point to `./vendor/`.
- **No LLMs, AI APIs, or chat sidebars.** All explanatory text is static, embedded in `data/catalogue.js`.
- **No analytics, telemetry, or tracking scripts.**

---

## 4. Code Style & Architecture

- **Language:** Modern JavaScript (ES2022), ES modules, no transpiler required.
- **Module boundaries:** Each file in `src/modules/` exports exactly one class. Each class handles one concern (Galaxy, BlackHole, etc.). Cross-module communication goes through `App.js` or events, not direct imports between sibling modules.
- **Naming conventions:**
  - Classes: `PascalCase`
  - Constants: `UPPER_SNAKE_CASE`
  - Private methods/fields: prefix with `_` (until `#` private fields are universally supported)
  - Files: `PascalCase.js` for classes, `camelCase.js` for utility/data files
- **No magic numbers** in physics or geometry code. Every numeric literal that represents a physical or design quantity must be a named constant or documented inline.
- **Error handling:** Wrap WebGL context creation in a try/catch; display a readable fallback message if WebGL 2 is unavailable.
- **Comments:** Public class methods get a one-line JSDoc comment. Physics formulae get the formula written as a comment directly above the code line.

---

## 5. UI & Accessibility

- **Glassmorphism panels** must use: `backdrop-filter: blur(12px) saturate(180%)`, `background: rgba(5,12,28,0.72)`, and a `1px` border with `rgba(100,180,255,0.25)`.
- **Typography:** Space Grotesk woff2 loaded locally; `system-ui, sans-serif` as fallback. Body text minimum `14px`, HUD labels minimum `12px`.
- **Contrast:** All body and label text must meet WCAG AA (≥ 4.5:1 against `#03050A` background). Use the palette defined in `design.md`.
- **Keyboard navigation:** All buttons and sliders must be reachable via Tab. Sliders must respond to arrow keys.
- **Responsive:** The layout must work at viewport widths from 1024px to 3840px. Panels reflow at < 1280px wide.

---

## 6. File & Repository Hygiene

- **`.gitignore`** must exclude: `node_modules/`, `.DS_Store`, `*.log`, `dist/`, `.env`.
- **No build step** required for the application to run. `index.html` opens directly.
- **Spec files** in `.kiro/specs/orion-nexus/` are the source of truth. If a requirement changes, update `requirements.md` before writing code.
- **Commit messages** follow Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `perf:`, `style:`.
- **Task tracking:** Mark tasks in `tasks.md` as `[x]` when complete. Never delete a task; add a note if scope changed.

---

## 7. Demo-Readiness

- Every interaction must produce **unmistakable visual feedback** within one frame: button press highlights, slider drag updates the scene live, click opens Telemetry Inspector within 100 ms.
- Scene transitions use **eased camera animation** (ease-in-out cubic, 1.0 s max). No hard cuts.
- The **FPS counter** must be visible at all times during the demo.
- The **time-warp control** must visibly accelerate planet motion when set to 10,000×.
