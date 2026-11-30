/**
 * src/core/App.js
 * Root application class: scene graph, RAF loop, scene switching,
 * hover & click raycasting, pulsar sound, landmark pins.
 */

import * as THREE from '../../vendor/three.module.min.js';
import { Renderer }  from './Renderer.js';
import { Controls, SCALE } from './Controls.js';

import { Galaxy }          from '../modules/Galaxy.js';
import { SolarSystem }     from '../modules/SolarSystem.js';
import { BlackHole }       from '../modules/BlackHole.js';
import { Pulsar }          from '../modules/Pulsar.js';
import { OrbitalSandbox }  from '../modules/OrbitalSandbox.js';
import { SpacetimeGrid }   from '../modules/SpacetimeGrid.js';

import { HUD }                from '../ui/HUD.js';
import { TelemetryInspector } from '../ui/TelemetryInspector.js';
import { NavPanel }           from '../ui/NavPanel.js';
import { SandboxControls }    from '../ui/SandboxControls.js';

import { CATALOGUE_MAP } from '../data/catalogue.js';
import { PHYSICS, schwarzschildRadius } from './constants.js';
import { timeDilationFactor, gravitationalRedshift } from '../modules/RelativityCalc.js';

const SCENE_META = {
  galactic:  { name: 'Milky Way — Galactic Scale',  scaleLabel: 'Galactic Scale · 100,000 ly', barLabel: '10,000 ly', camPos: new THREE.Vector3(0, 40, 80)  },
  solar:     { name: 'Solar System',                scaleLabel: 'Stellar Scale · ~1 ly',        barLabel: '10 AU',     camPos: new THREE.Vector3(0, 25, 50)  },
  trappist:  { name: 'TRAPPIST-1 System',           scaleLabel: 'Stellar Scale · ~0.1 ly',      barLabel: '0.1 AU',    camPos: new THREE.Vector3(0, 2,  5)   },
  blackhole: { name: 'Sagittarius A*',              scaleLabel: 'Compact Scale · r_s',          barLabel: '10 r_s',    camPos: new THREE.Vector3(0, 10, 20)  },
  ton618:    { name: 'TON 618 Quasar',              scaleLabel: 'Compact Scale · r_s',          barLabel: '10 r_s',    camPos: new THREE.Vector3(0, 10, 20)  },
  compact:   { name: 'Crab Pulsar',                 scaleLabel: 'Compact Scale · km',           barLabel: '100 km',    camPos: new THREE.Vector3(0, 10, 20)  },
  sandbox:   { name: 'Orbital Sandbox',             scaleLabel: 'Sandbox Scale · AU',           barLabel: '10 AU',     camPos: new THREE.Vector3(0, 40, 60)  },
};

export class App {
  constructor(canvas) {
    this._canvas        = canvas;
    this._activeScene   = 'galactic';
    this._modules       = {};
    this._landmarkPins  = null;
    this._sandbox       = null;
    this._sandboxControls = null;
    this._activePulsar  = null;   // reference to current Pulsar instance for sound

    // ── Camera ───────────────────────────────────────────────────────────
    this._camera = new THREE.PerspectiveCamera(
      55,
      (window.innerWidth || 1280) / (window.innerHeight || 720),
      0.01, 10000
    );
    this._camera.position.set(0, 40, 80);
    this._camera.lookAt(0, 0, 0);

    // ── Scene ────────────────────────────────────────────────────────────
    this._scene = new THREE.Scene();
    this._scene.background = new THREE.Color(0x03050A);

    // ── Renderer ─────────────────────────────────────────────────────────
    this._renderer = new Renderer(canvas);
    this._renderer.setSceneCamera(this._scene, this._camera);

    // ── Controls ─────────────────────────────────────────────────────────
    this._controls = new Controls(this._camera, canvas);

    // ── Clock ────────────────────────────────────────────────────────────
    this._clock    = new THREE.Clock();
    this._timeWarp = 1;

    // ── Background starfield ─────────────────────────────────────────────
    this._parallaxStars = this._buildParallaxStars();
    this._scene.add(this._parallaxStars);

    // ── Spacetime grid ───────────────────────────────────────────────────
    this._stGrid = new SpacetimeGrid();
    this._scene.add(this._stGrid.object3D);

    // ── Scene lighting ───────────────────────────────────────────────────
    // Dim ambient so planets catch light from the star only
    const ambient  = new THREE.AmbientLight(0xffffff, 0.08);
    const sunLight = new THREE.PointLight(0xFFF5C0, 4.0, 500, 1.6);
    sunLight.position.set(0, 0, 0);
    this._scene.add(ambient, sunLight);
    this._sunLight = sunLight;

    // ── UI ───────────────────────────────────────────────────────────────
    this._hud      = new HUD({ onTimeWarpChange: w => { this._timeWarp = w; } });
    this._telInsp  = new TelemetryInspector();
    this._navPanel = new NavPanel(id => this._switchScene(id));

    // ── Raycaster (click + hover) ─────────────────────────────────────────
    this._raycaster   = new THREE.Raycaster();
    this._mouse       = new THREE.Vector2(-9999, -9999);
    this._mouseMoved  = false;

    // ── Wire events, build first scene ───────────────────────────────────
    this._bindEvents();
    this._buildScene('galactic');
    const meta = SCENE_META.galactic;
    this._hud.setSceneName(meta.name);
    this._hud.setScaleLabel(meta.scaleLabel);
    this._hud.updateScaleBar(10, meta.barLabel, 160);

    // ── RAF ───────────────────────────────────────────────────────────────
    this._animId = requestAnimationFrame(() => this._loop());
  }

  // ── RAF loop ─────────────────────────────────────────────────────────────

  _loop() {
    this._updateLandmarkPinPositions();

    const dt = Math.min(this._clock.getDelta(), 0.1);
    this._hud.recordFrame(dt);
    this._update(dt);
    this._renderer.render();

    this._animId = requestAnimationFrame(() => this._loop());
  }

  _update(dt) {
    this._controls.update(dt);

    const mod = this._modules[this._activeScene];
    if (mod?.update) mod.update(dt, this._timeWarp);

    this._stGrid.update();

    // Hover raycasting (every frame, cheap — just updates tooltip)
    if (this._mouseMoved) {
      this._mouseMoved = false;
      this._doHoverRaycast();
    }

    const cam = this._camera.position;
    this._hud.setCameraCoords(
      cam.x, cam.y, cam.z,
      this._activeScene === 'galactic' ? 'kly' : 'AU'
    );

    this._updateRelativityPanel();
  }

  // ── Raycasting ────────────────────────────────────────────────────────────

  /** Collect all intersectable objects in the active scene. */
  _getHittableObjects() {
    const objects = [];
    // Traverse and collect only meshes that have a catalogueId tag
    this._scene.traverse(obj => {
      if (obj.isMesh && (obj.userData.catalogueId || obj.userData.id)) {
        objects.push(obj);
      }
    });
    return objects;
  }

  _doHoverRaycast() {
    this._raycaster.setFromCamera(this._mouse, this._camera);
    const hits = this._raycaster.intersectObjects(this._getHittableObjects(), false);
    if (hits.length > 0) {
      const cid = hits[0].object.userData.catalogueId ?? hits[0].object.userData.id;
      if (cid && CATALOGUE_MAP.has(cid)) {
        // Convert NDC mouse back to screen for tooltip position
        const sx = (this._mouse.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-this._mouse.y * 0.5 + 0.5) * window.innerHeight;
        this._telInsp.showTooltip(cid, { x: sx, y: sy });
        this._canvas.style.cursor = 'pointer';
        return;
      }
    }
    this._telInsp.hideTooltip();
    this._canvas.style.cursor = 'default';
  }

  _onCanvasClick(event) {
    if (event.target !== this._canvas) return;

    const rect = this._canvas.getBoundingClientRect();
    const nx   =  ((event.clientX - rect.left) / rect.width)  * 2 - 1;
    const ny   = -((event.clientY - rect.top)  / rect.height) * 2 + 1;

    this._raycaster.setFromCamera(new THREE.Vector2(nx, ny), this._camera);
    const hits = this._raycaster.intersectObjects(this._getHittableObjects(), false);

    if (hits.length > 0) {
      const obj = hits[0].object;
      const cid = obj.userData.catalogueId ?? obj.userData.id;
      if (cid && CATALOGUE_MAP.has(cid)) {
        this._telInsp.showForObject(cid, { x: event.clientX, y: event.clientY });
        return;
      }
    }

    // Click on empty space
    if (this._telInsp.active) {
      this._telInsp.hide();
      return;
    }

    if (['galactic', 'solar', 'trappist'].includes(this._activeScene)) {
      const plane    = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const worldPos = new THREE.Vector3();
      this._raycaster.ray.intersectPlane(plane, worldPos);
      this._telInsp.showForSpace(worldPos, { x: event.clientX, y: event.clientY });
    }
  }

  // ── Scene management ──────────────────────────────────────────────────────

  _switchScene(id) {
    if (id === this._activeScene) return;

    // Dispose old module
    const old = this._modules[this._activeScene];
    if (old) {
      this._scene.remove(old.object3D);
      old.dispose?.();
      delete this._modules[this._activeScene];
    }

    // Clear pulsar sound ref
    this._activePulsar = null;

    document.querySelectorAll('.landmark-pin').forEach(el => el.remove());
    this._landmarkPins = null;
    this._telInsp.hide();

    this._activeScene = id;
    this._buildScene(id);

    const meta = SCENE_META[id] ?? SCENE_META.galactic;

    this._controls.transitionTo(
      ['blackhole','ton618','compact'].includes(id) ? SCALE.COMPACT :
       id === 'galactic'                            ? SCALE.GALACTIC : SCALE.STELLAR,
      meta.camPos
    );

    this._hud.setSceneName(meta.name);
    this._hud.setScaleLabel(meta.scaleLabel);
    this._hud.updateScaleBar(10, meta.barLabel, 160);

    document.getElementById('sandbox-panel')?.classList.toggle(
      'visible', id === 'sandbox');
    document.getElementById('relativity-panel')?.classList.toggle(
      'visible', ['blackhole','ton618','compact'].includes(id));
    document.getElementById('bh-selector')?.classList.toggle(
      'visible', ['blackhole','ton618'].includes(id));

    // Show sound button only for pulsar
    const soundBtn = document.getElementById('sound-btn');
    if (soundBtn) soundBtn.style.display = id === 'compact' ? 'flex' : 'none';

    if (id === 'sandbox') this._stGrid.setVisible(true);

    this._navPanel.setActive(id);
  }

  _buildScene(id) {
    let mod;

    switch (id) {
      case 'galactic':
        mod = new Galaxy();
        this._stGrid.setMasses([
          { x: 0, z: 0, mass_norm: 4.154e6 },
          { x: 26, z: 4, mass_norm: 1 },
        ]);
        this._buildLandmarkPins(mod);
        break;

      case 'solar':
        mod = new SolarSystem('solar');
        this._sunLight.position.set(0, 0, 0);
        this._stGrid.setMasses([{ x: 0, z: 0, mass_norm: 1 }]);
        break;

      case 'trappist':
        mod = new SolarSystem('trappist');
        this._sunLight.position.set(0, 0, 0);
        this._stGrid.setMasses([{ x: 0, z: 0, mass_norm: 0.0898 }]);
        break;

      case 'blackhole':
        mod = new BlackHole('sgr_a');
        this._stGrid.setMasses([{ x: 0, z: 0, mass_norm: 4.154e6 }]);
        break;

      case 'ton618':
        mod = new BlackHole('ton618');
        this._stGrid.setMasses([{ x: 0, z: 0, mass_norm: 6.6e10 }]);
        break;

      case 'compact': {
        const p = new Pulsar();
        this._activePulsar = p;
        mod = p;
        this._stGrid.setMasses([{ x: 0, z: 0, mass_norm: 1.4 }]);
        // Show sound button, reflect current mute state
        const soundBtn = document.getElementById('sound-btn');
        if (soundBtn) {
          soundBtn.style.display = 'flex';
          soundBtn.textContent = '🔇 Pulsar Sound: OFF';
        }
        break;
      }

      case 'sandbox': {
        this._sandbox = new OrbitalSandbox(data => this._hud.updateSandboxReadout(data));
        this._sandboxControls = new SandboxControls(this._sandbox);
        this._sandboxControls.show();
        mod = this._sandbox;
        this._stGrid.setMasses([{ x: 0, z: 0, mass_norm: 1 }]);
        break;
      }

      default:
        mod = new Galaxy();
        this._buildLandmarkPins(mod);
    }

    this._scene.add(mod.object3D);
    this._modules[id] = mod;
  }

  // ── Landmark pins (galactic view) ─────────────────────────────────────────

  _buildLandmarkPins(galaxyModule) {
    document.querySelectorAll('.landmark-pin').forEach(el => el.remove());

    const landmarks = [
      { id: 'sgr_a',            label: 'Sagittarius A*'     },
      { id: 'orion_arm',        label: 'Solar System'        },
      { id: 'pillars_creation', label: 'Pillars of Creation' },
      { id: 'crab_nebula',      label: 'Crab Nebula'         },
      { id: 'andromeda',        label: 'Andromeda M31'       },
    ];

    const hud = document.getElementById('hud');
    this._landmarkPins = landmarks.map(lm => {
      const worldPos = galaxyModule.getLandmarkPosition?.(lm.id) ?? new THREE.Vector3(0, 0, 0);
      const el = document.createElement('div');
      el.className = 'landmark-pin';
      el.dataset.id = lm.id;
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', lm.label);
      el.innerHTML = `<div class="landmark-pin-dot"></div><div class="landmark-pin-label">${lm.label}</div>`;

      el.addEventListener('click', e => {
        this._telInsp.showForObject(lm.id, { x: e.clientX, y: e.clientY });
        e.stopPropagation();
      });
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          const sp = this._worldToScreen(worldPos);
          this._telInsp.showForObject(lm.id, { x: sp.x, y: sp.y });
        }
      });
      hud.appendChild(el);
      return { el, worldPos };
    });
  }

  _updateLandmarkPinPositions() {
    if (!this._landmarkPins) return;
    for (const pin of this._landmarkPins) {
      const sp = this._worldToScreen(pin.worldPos);
      const vis = sp.z > 0 && sp.z < 1
        && sp.x > 0 && sp.x < window.innerWidth
        && sp.y > 0 && sp.y < window.innerHeight;
      pin.el.style.display = vis ? 'block' : 'none';
      if (vis) { pin.el.style.left = `${sp.x}px`; pin.el.style.top = `${sp.y}px`; }
    }
  }

  // ── Relativity panel ──────────────────────────────────────────────────────

  _updateRelativityPanel() {
    const panel = document.getElementById('relativity-panel');
    if (!panel?.classList.contains('visible')) return;

    const slider = document.getElementById('slider-rel-dist');
    if (!slider) return;

    const id    = this._activeScene === 'ton618' ? 'ton618' : 'sgr_a';
    const entry = CATALOGUE_MAP.get(id);
    if (!entry) return;

    const rFactor  = parseFloat(slider.value);
    const r_s      = schwarzschildRadius(entry.mass_kg);
    const r_m      = rFactor * r_s;
    const dilation = timeDilationFactor(r_m, entry.mass_kg);
    const redshift  = gravitationalRedshift(r_m, entry.mass_kg);

    _setElText('rel-dilation',   dilation.toFixed(6));
    _setElText('rel-redshift',   redshift.toFixed(6));
    _setElText('rel-dist-label', `${rFactor.toFixed(1)} r_s`);

    const svg = document.querySelector('.lensing-rings-svg');
    if (svg) {
      const cx = 60, cy = 60, r0 = 30;
      const rings = [1.0, 1.4, 2.0, 3.0].map((f, i) => {
        const r = Math.min(r0 * f * (1 / Math.sqrt(rFactor / 3)), 58);
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#4FC3F7" stroke-width="${Math.max(0.4, 1.5 - i * 0.3)}" opacity="${Math.max(0.1, 0.8 - i * 0.15)}"/>`;
      }).join('');
      svg.innerHTML = `<circle cx="${cx}" cy="${cy}" r="8" fill="#000000"/>${rings}<circle cx="${cx}" cy="${cy}" r="8" fill="#000000"/>`;
    }
  }

  // ── World → screen ────────────────────────────────────────────────────────

  _worldToScreen(worldPos) {
    const v = worldPos.clone().project(this._camera);
    return new THREE.Vector3(
      ( v.x * 0.5 + 0.5) * window.innerWidth,
      (-v.y * 0.5 + 0.5) * window.innerHeight,
      v.z
    );
  }

  // ── Background starfield ──────────────────────────────────────────────────

  _buildParallaxStars() {
    const count     = 5000;
    const positions = new Float32Array(count * 3);
    const colors    = new Float32Array(count * 3);

    // Colour temperature distribution for background stars
    const starColors = [
      [0.7, 0.8, 1.0],   // B — blue-white
      [0.9, 0.9, 1.0],   // A — white
      [1.0, 1.0, 0.9],   // F — pale yellow
      [1.0, 0.95, 0.75], // G — yellow
      [1.0, 0.82, 0.55], // K — orange
      [1.0, 0.55, 0.35], // M — red-orange
    ];
    const weights = [0.03, 0.10, 0.15, 0.20, 0.30, 0.22];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      const r     = 600 + Math.random() * 3800;
      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      // Pick colour by weight
      let rnd = Math.random(), cum = 0, ci = 0;
      for (let j = 0; j < weights.length; j++) {
        cum += weights[j];
        if (rnd < cum) { ci = j; break; }
      }
      const sc = starColors[ci];
      colors[i * 3]     = sc[0];
      colors[i * 3 + 1] = sc[1];
      colors[i * 3 + 2] = sc[2];
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color',    new THREE.Float32BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size:            1.4,
      sizeAttenuation: false,
      vertexColors:    true,
      transparent:     true,
      opacity:         0.85,
    });
    return new THREE.Points(geo, mat);
  }

  // ── Event binding ─────────────────────────────────────────────────────────

  _bindEvents() {
    this._canvas.addEventListener('click',     e => this._onCanvasClick(e));
    this._canvas.addEventListener('mousemove', e => {
      const rect   = this._canvas.getBoundingClientRect();
      this._mouse.x  =  ((e.clientX - rect.left) / rect.width)  * 2 - 1;
      this._mouse.y  = -((e.clientY - rect.top)  / rect.height) * 2 + 1;
      this._mouseMoved = true;
    });
    this._canvas.addEventListener('mouseleave', () => {
      this._telInsp.hideTooltip();
      this._canvas.style.cursor = 'default';
    });

    // Spacetime grid toggle
    document.getElementById('grid-toggle-btn')?.addEventListener('click', e => {
      const on = !this._stGrid.visible;
      this._stGrid.setVisible(on);
      e.currentTarget.classList.toggle('active', on);
    });

    // Pulsar sound toggle
    document.getElementById('sound-btn')?.addEventListener('click', e => {
      if (!this._activePulsar) return;
      const on = this._activePulsar.sound.toggle();
      e.currentTarget.textContent = on ? '🔊 Pulsar Sound: ON' : '🔇 Pulsar Sound: OFF';
    });

    // Black hole object selector
    document.querySelectorAll('.bh-btn[data-bh]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.bh-btn[data-bh]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const id  = btn.dataset.bh;
        const old = this._modules[this._activeScene];
        if (old) { this._scene.remove(old.object3D); old.dispose?.(); }
        const newMod = new BlackHole(id);
        this._scene.add(newMod.object3D);
        this._modules[this._activeScene] = newMod;
        this._hud.setSceneName(newMod.name);
      });
    });

    window.addEventListener('resize', () => this._onResize());
    this._onResize();
  }

  _onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this._camera.aspect = w / h;
    this._camera.updateProjectionMatrix();
    this._renderer.setSize(w, h);
  }

  dispose() {
    cancelAnimationFrame(this._animId);
    this._controls.dispose();
    this._renderer.dispose();
    for (const mod of Object.values(this._modules)) mod.dispose?.();
    this._stGrid.dispose();
  }
}

function _setElText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}
